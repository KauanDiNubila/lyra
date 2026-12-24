package app.lyra.identity;

import app.lyra.TestUsers;
import app.lyra.TestcontainersConfiguration;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.oauth2.client.endpoint.OAuth2AccessTokenResponseClient;
import org.springframework.security.oauth2.client.endpoint.OAuth2AuthorizationCodeGrantRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.OAuth2AccessToken.TokenType;
import org.springframework.security.oauth2.core.endpoint.OAuth2AccessTokenResponse;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoderFactory;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.util.MultiValueMap;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import({TestcontainersConfiguration.class, GoogleSignInTest.FakeGoogle.class})
class GoogleSignInTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient jdbc;

    @Autowired
    private FakeGoogle google;

    @AfterEach
    void removeWhatTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    void theSessionOnlyLastsThirtyDaysAfterTheSignIn() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String googleAddress = mvc.perform(get("/oauth2/authorization/google").session(session))
                .andReturn().getResponse().getRedirectedUrl();
        MultiValueMap<String, String> sentToGoogle = UriComponentsBuilder.fromUriString(googleAddress).build().getQueryParams();
        google.nonceOfTheSignIn = decoded(sentToGoogle.getFirst("nonce"));

        mvc.perform(get("/login/oauth2/code/google").session(session)
                        .param("code", "any-code")
                        .param("state", decoded(sentToGoogle.getFirst("state"))))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/app/"));

        assertThat(session.getMaxInactiveInterval()).isEqualTo(Duration.ofDays(30).toSeconds());
        mvc.perform(get("/api/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ana@example.com"));
    }

    private static String decoded(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    @TestConfiguration
    static class FakeGoogle {

        private String nonceOfTheSignIn;

        @Bean
        OAuth2AccessTokenResponseClient<OAuth2AuthorizationCodeGrantRequest> tokenClient() {
            return request -> OAuth2AccessTokenResponse.withToken("access-token")
                    .tokenType(TokenType.BEARER)
                    .expiresIn(60)
                    .additionalParameters(Map.of("id_token", "any-id-token"))
                    .build();
        }

        @Bean
        JwtDecoderFactory<ClientRegistration> idTokenDecoder() {
            return registration -> idToken -> Jwt.withTokenValue(idToken)
                    .header("alg", "none")
                    .issuer("https://accounts.google.com")
                    .subject("ana")
                    .claim("nonce", nonceOfTheSignIn)
                    .claim("email", "ana@example.com")
                    .claim("email_verified", true)
                    .claim("name", "Ana")
                    .issuedAt(Instant.now())
                    .expiresAt(Instant.now().plusSeconds(60))
                    .build();
        }
    }
}
