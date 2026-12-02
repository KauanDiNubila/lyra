package app.lyra.identity.application.service;

import app.lyra.identity.domain.AuthProvider;
import app.lyra.identity.domain.ProfilePictureNotFoundException;
import app.lyra.identity.domain.User;
import app.lyra.identity.domain.UserNotFoundException;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProfilePictureServicesTest {

    private final InMemoryUserRepository users = new InMemoryUserRepository();
    private final InMemoryProfilePictureRepository pictures = new InMemoryProfilePictureRepository();
    private final ChangeProfilePictureService change = new ChangeProfilePictureService(users, pictures);
    private final GetProfilePictureService get = new GetProfilePictureService(pictures);
    private final byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3};

    private User signedInUser() {
        User user = User.create(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana");
        users.save(user);
        return user;
    }

    @Test
    void keepsThePictureAndMarksTheUser() {
        User user = signedInUser();

        change.change(user.getId(), jpeg);

        assertThat(get.get(user.getId()).content()).isEqualTo(jpeg);
        assertThat(users.findById(user.getId()).orElseThrow().hasCustomPicture()).isTrue();
    }

    @Test
    void removesThePictureAndUnmarksTheUser() {
        User user = signedInUser();
        change.change(user.getId(), jpeg);

        change.remove(user.getId());

        assertThat(users.findById(user.getId()).orElseThrow().hasCustomPicture()).isFalse();
        assertThatThrownBy(() -> get.get(user.getId())).isInstanceOf(ProfilePictureNotFoundException.class);
    }

    @Test
    void refusesWhatIsNotAJpegAndKeepsTheUserAsItWas() {
        User user = signedInUser();

        assertThatThrownBy(() -> change.change(user.getId(), new byte[]{1, 2, 3, 4}))
                .isInstanceOf(InvalidInputException.class);

        assertThat(users.findById(user.getId()).orElseThrow().hasCustomPicture()).isFalse();
        assertThat(pictures.find(user.getId())).isEmpty();
    }

    @Test
    void refusesAnUnknownUser() {
        UserId stranger = UserId.random();

        assertThatThrownBy(() -> change.change(stranger, jpeg)).isInstanceOf(UserNotFoundException.class);
        assertThatThrownBy(() -> change.remove(stranger)).isInstanceOf(UserNotFoundException.class);
    }

    @Test
    void doesNotFindThePictureOfAUserWithout() {
        assertThatThrownBy(() -> get.get(UserId.random())).isInstanceOf(ProfilePictureNotFoundException.class);
    }
}
