package app.lyra.identity.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProfilePictureTest {

    static byte[] jpeg(int size) {
        byte[] bytes = new byte[size];
        bytes[0] = (byte) 0xFF;
        bytes[1] = (byte) 0xD8;
        bytes[2] = (byte) 0xFF;
        return bytes;
    }

    @Test
    void acceptsAJpegWithinTheLimit() {
        assertThat(new ProfilePicture(jpeg(1024)).content()).hasSize(1024);
        assertThat(new ProfilePicture(jpeg(ProfilePicture.MAX_BYTES)).content()).hasSize(ProfilePicture.MAX_BYTES);
    }

    @Test
    void refusesAMissingOrEmptyPicture() {
        assertThatThrownBy(() -> new ProfilePicture(null)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new ProfilePicture(new byte[0])).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void refusesAPictureOverTheLimit() {
        assertThatThrownBy(() -> new ProfilePicture(jpeg(ProfilePicture.MAX_BYTES + 1)))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("The picture must have at most 256 KiB");
    }

    @Test
    void refusesWhatIsNotAJpeg() {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 1, 2, 3, 4};

        assertThatThrownBy(() -> new ProfilePicture(png))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("The picture must be a JPEG image");
        assertThatThrownBy(() -> new ProfilePicture(new byte[]{(byte) 0xFF, (byte) 0xD8}))
                .isInstanceOf(InvalidInputException.class);
    }
}
