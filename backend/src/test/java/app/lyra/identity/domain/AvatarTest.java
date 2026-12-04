package app.lyra.identity.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AvatarTest {

    private static final String GOOGLE = "https://lh3.googleusercontent.com/a/ana";

    @Test
    void hasNoPictureByDefault() {
        assertThat(Avatar.NONE.googleUrl()).isNull();
        assertThat(Avatar.NONE.hasCustomPicture()).isFalse();
    }

    @Test
    void keepsAnHttpsAddressAndTreatsABlankOneAsNone() {
        assertThat(new Avatar(" " + GOOGLE + " ", null).googleUrl()).isEqualTo(GOOGLE);
        assertThat(new Avatar("  ", null).googleUrl()).isNull();
    }

    @Test
    void refusesAnAddressThatIsNotHttpsOrIsTooLong() {
        assertThatThrownBy(() -> new Avatar("http://example.com/ana.png", null)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new Avatar("https://example.com/" + "a".repeat(2040), null)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void changesOneSourceAndKeepsTheOther() {
        Instant at = Instant.parse("2026-12-02T10:00:00Z");

        Avatar custom = new Avatar(GOOGLE, null).withCustomPicture(at);

        assertThat(custom.hasCustomPicture()).isTrue();
        assertThat(custom.googleUrl()).isEqualTo(GOOGLE);
        assertThat(custom.withGoogleUrl(null).customPictureUpdatedAt()).isEqualTo(at);
        assertThat(custom.withCustomPicture(null).hasCustomPicture()).isFalse();
    }
}
