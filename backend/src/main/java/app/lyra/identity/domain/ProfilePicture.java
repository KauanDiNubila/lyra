package app.lyra.identity.domain;

import app.lyra.shared.domain.InvalidInputException;

public record ProfilePicture(byte[] content) {

    public static final int MAX_BYTES = 256 * 1024;

    public ProfilePicture {
        if (content == null || content.length == 0) {
            throw new InvalidInputException("The picture is required");
        }
        if (content.length > MAX_BYTES) {
            throw new InvalidInputException("The picture must have at most 256 KiB");
        }
        if (!isJpeg(content)) {
            throw new InvalidInputException("The picture must be a JPEG image");
        }
    }

    private static boolean isJpeg(byte[] bytes) {
        return bytes.length > 3 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF;
    }
}
