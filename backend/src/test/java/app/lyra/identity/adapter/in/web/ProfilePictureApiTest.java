package app.lyra.identity.adapter.in.web;

import app.lyra.TestSessions;
import app.lyra.TestcontainersConfiguration;
import app.lyra.identity.application.port.in.SignInUseCase;
import app.lyra.identity.application.port.in.SignInUseCase.SignInCommand;
import app.lyra.identity.domain.AuthProvider;
import app.lyra.identity.domain.ProfilePicture;
import app.lyra.identity.domain.User;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ProfilePictureApiTest {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3, 4};

    @Autowired
    private MockMvc mvc;

    @Autowired
    private SignInUseCase signIn;

    @Autowired
    private JdbcClient jdbc;

    @AfterEach
    void removeWhatTheTestCreated() {
        jdbc.sql("delete from app_user").update();
    }

    private User signedInUser() {
        return signIn.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana",
                "https://lh3.googleusercontent.com/a/ana"));
    }

    @Test
    void keepsThePictureServesItAndPointsMeToIt() throws Exception {
        User user = signedInUser();

        mvc.perform(put("/api/me/picture").contentType(MediaType.IMAGE_JPEG).content(JPEG).with(TestSessions.of(user.getId())))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/me/picture").with(TestSessions.of(user.getId())))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string("Cache-Control", containsString("private")))
                .andExpect(content().bytes(JPEG));
        mvc.perform(get("/api/me").with(TestSessions.of(user.getId())))
                .andExpect(jsonPath("$.hasCustomPicture").value(true))
                .andExpect(jsonPath("$.pictureUrl").value(startsWith("/api/me/picture?v=")));
    }

    @Test
    void goesBackToTheGooglePictureWhenTheCustomOneIsRemoved() throws Exception {
        User user = signedInUser();
        mvc.perform(put("/api/me/picture").contentType(MediaType.IMAGE_JPEG).content(JPEG).with(TestSessions.of(user.getId())))
                .andExpect(status().isNoContent());

        mvc.perform(delete("/api/me/picture").with(TestSessions.of(user.getId())))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/me").with(TestSessions.of(user.getId())))
                .andExpect(jsonPath("$.hasCustomPicture").value(false))
                .andExpect(jsonPath("$.pictureUrl").value("https://lh3.googleusercontent.com/a/ana"));
        mvc.perform(get("/api/me/picture").with(TestSessions.of(user.getId())))
                .andExpect(status().isNotFound());
    }

    @Test
    void refusesWhatIsNotAJpegAndKeepsTheUserAsItWas() throws Exception {
        User user = signedInUser();

        mvc.perform(put("/api/me/picture").contentType(MediaType.IMAGE_JPEG).content(new byte[]{1, 2, 3, 4})
                        .with(TestSessions.of(user.getId())))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/me/picture").contentType(MediaType.IMAGE_PNG).content(JPEG).with(TestSessions.of(user.getId())))
                .andExpect(status().isUnsupportedMediaType());

        assertThat(jdbc.sql("select count(*) from user_picture").query(Integer.class).single()).isZero();
    }

    @Test
    void changingThePictureNeedsTheCsrfToken() throws Exception {
        User user = signedInUser();

        mvc.perform(put("/api/me/picture").contentType(MediaType.IMAGE_JPEG).content(JPEG)
                        .with(user(user.getId().toString())))
                .andExpect(status().isForbidden());
    }

    @Test
    void answersUnauthorizedWithoutASession() throws Exception {
        mvc.perform(get("/api/me/picture")).andExpect(status().isUnauthorized());
    }

    @Test
    void deletingTheAccountDeletesThePicture() throws Exception {
        User user = signedInUser();
        mvc.perform(put("/api/me/picture").contentType(MediaType.IMAGE_JPEG).content(JPEG).with(TestSessions.of(user.getId())))
                .andExpect(status().isNoContent());

        mvc.perform(delete("/api/me").with(TestSessions.of(user.getId()))).andExpect(status().isNoContent());

        assertThat(jdbc.sql("select count(*) from user_picture").query(Integer.class).single()).isZero();
    }

    @Test
    void refusesAPictureOverTheLimit() throws Exception {
        User user = signedInUser();
        byte[] tooBig = new byte[ProfilePicture.MAX_BYTES + 1000];
        tooBig[0] = (byte) 0xFF;
        tooBig[1] = (byte) 0xD8;
        tooBig[2] = (byte) 0xFF;

        mvc.perform(put("/api/me/picture").contentType(MediaType.IMAGE_JPEG).content(tooBig).with(TestSessions.of(user.getId())))
                .andExpect(status().isBadRequest());

        assertThat(jdbc.sql("select count(*) from user_picture").query(Integer.class).single()).isZero();
    }

    @Test
    void exportsThePictureOfTheAccount() throws Exception {
        User user = signedInUser();
        mvc.perform(get("/api/me/export").with(TestSessions.of(user.getId())))
                .andExpect(jsonPath("$.account.pictureJpegBase64").isEmpty());
        mvc.perform(put("/api/me/picture").contentType(MediaType.IMAGE_JPEG).content(JPEG).with(TestSessions.of(user.getId())))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/me/export").with(TestSessions.of(user.getId())))
                .andExpect(jsonPath("$.account.pictureJpegBase64").value(Base64.getEncoder().encodeToString(JPEG)));
    }
}
