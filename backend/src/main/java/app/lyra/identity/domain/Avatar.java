package app.lyra.identity.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.time.Instant;

public record Avatar(String googleUrl, Instant customPictureUpdatedAt) {

    public static final Avatar NONE = new Avatar(null, null);

    private static final int MAX_URL_LENGTH = 2048;

    public Avatar {
        googleUrl = validUrl(googleUrl);
    }

    public Avatar withGoogleUrl(String url) {
        return new Avatar(url, customPictureUpdatedAt);
    }

    public Avatar withCustomPicture(Instant updatedAt) {
        return new Avatar(googleUrl, updatedAt);
    }

    public boolean hasCustomPicture() {
        return customPictureUpdatedAt != null;
    }

    private static String validUrl(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        String trimmed = url.trim();
        if (!trimmed.startsWith("https://") || trimmed.length() > MAX_URL_LENGTH) {
            throw new InvalidInputException("The picture must be an https address of at most " + MAX_URL_LENGTH + " characters");
        }
        return trimmed;
    }
}
