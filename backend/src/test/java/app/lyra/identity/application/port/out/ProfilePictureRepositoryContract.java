package app.lyra.identity.application.port.out;

import app.lyra.identity.domain.ProfilePicture;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

public interface ProfilePictureRepositoryContract {

    ProfilePictureRepository repository();

    UserId existingUser();

    private static ProfilePicture picture(int marker) {
        byte[] bytes = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) marker, 1, 2, 3};
        return new ProfilePicture(bytes);
    }

    @Test
    default void savesAPictureAndFindsIt() {
        UserId user = existingUser();

        repository().save(user, picture(1));

        assertThat(repository().find(user).orElseThrow().content()).isEqualTo(picture(1).content());
    }

    @Test
    default void savingAgainReplacesThePicture() {
        UserId user = existingUser();
        repository().save(user, picture(1));

        repository().save(user, picture(2));

        assertThat(repository().find(user).orElseThrow().content()).isEqualTo(picture(2).content());
    }

    @Test
    default void findsNothingForAUserWithoutPicture() {
        assertThat(repository().find(existingUser())).isEmpty();
    }

    @Test
    default void deletesThePictureAndIgnoresAMissingOne() {
        UserId user = existingUser();
        repository().save(user, picture(1));

        repository().delete(user);
        repository().delete(user);

        assertThat(repository().find(user)).isEmpty();
    }
}
