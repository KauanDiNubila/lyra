package app.lyra.identity.adapter.in.web;

import app.lyra.identity.application.port.in.GetCurrentUserUseCase;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.savedrequest.NullRequestCache;

import java.time.Duration;

@Slf4j
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
class SecurityConfiguration {

    private final GoogleOidcUserService googleOidcUserService;
    private final ProblemDetailsAuthenticationEntryPoint authenticationEntryPoint;
    private final SessionAwareAccessDeniedHandler accessDeniedHandler;
    private final GetCurrentUserUseCase getCurrentUser;

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http,
                                            @Value("${server.servlet.session.cookie.max-age}") Duration signedInSession) {
        http
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .oauth2Login(login -> login
                        .userInfoEndpoint(userInfo -> userInfo.oidcUserService(googleOidcUserService))
                        .successHandler(signInSuccessHandler(signedInSession))
                        .failureHandler(signInFailureHandler()))
                .logout(logout -> logout
                        .logoutUrl("/api/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                .csrf(csrf -> csrf.spa())
                .requestCache(cache -> cache.requestCache(new NullRequestCache()))
                .addFilterBefore(new SignedInUserFilter(getCurrentUser, authenticationEntryPoint), AuthorizationFilter.class)
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler));
        return http.build();
    }

    private static AuthenticationSuccessHandler signInSuccessHandler(Duration signedInSession) {
        AuthenticationSuccessHandler redirect = new SimpleUrlAuthenticationSuccessHandler("/app/");
        return (request, response, authentication) -> {
            request.getSession().setMaxInactiveInterval((int) signedInSession.toSeconds());
            redirect.onAuthenticationSuccess(request, response, authentication);
        };
    }

    private static AuthenticationFailureHandler signInFailureHandler() {
        AuthenticationFailureHandler redirect = new SimpleUrlAuthenticationFailureHandler("/app/?login=failed");
        return (request, response, exception) -> {
            String reason = exception instanceof OAuth2AuthenticationException oauth ? oauth.getError().toString() : exception.getMessage();
            log.warn("Sign-in failed: {}", String.valueOf(reason).replaceAll("\\R", " "));
            redirect.onAuthenticationFailure(request, response, exception);
        };
    }
}
