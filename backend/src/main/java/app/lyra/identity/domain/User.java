package app.lyra.identity.domain;

import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.EqualsAndHashCode;
import lombok.Getter;

import java.time.Instant;
import java.util.Locale;

@Getter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class User {

    private static final int MAX_PICTURE_URL_LENGTH = 2048;

    @EqualsAndHashCode.Include
    private final UserId id;
    private final AuthProvider provider;
    private final String providerSubject;
    private final String email;
    private final String name;
    private final String pictureUrl;
    private final Instant customPictureUpdatedAt;
    private final Instant createdAt;

    public User(UserId id, AuthProvider provider, String providerSubject, String email, String name, String pictureUrl,
                Instant customPictureUpdatedAt, Instant createdAt) {
        if (id == null || provider == null || createdAt == null) {
            throw new InvalidInputException("A user needs an id, a provider and a creation date");
        }
        if (providerSubject == null || providerSubject.isBlank()) {
            throw new InvalidInputException("The subject of the provider is required");
        }
        if (email == null || email.isBlank()) {
            throw new InvalidInputException("The e-mail is required");
        }
        this.id = id;
        this.provider = provider;
        this.providerSubject = providerSubject;
        this.email = email.trim().toLowerCase(Locale.ROOT);
        this.name = name == null || name.isBlank() ? this.email : name.trim();
        this.pictureUrl = validPictureUrl(pictureUrl);
        this.customPictureUpdatedAt = customPictureUpdatedAt;
        this.createdAt = createdAt;
    }

    public static User create(AuthProvider provider, String providerSubject, String email, String name) {
        return new User(UserId.random(), provider, providerSubject, email, name, null, null, Instant.now());
    }

    public User withProfile(String newEmail, String newName) {
        return new User(id, provider, providerSubject, newEmail, newName, pictureUrl, customPictureUpdatedAt,
                createdAt);
    }

    public User withPicture(String newPictureUrl) {
        return new User(id, provider, providerSubject, email, name, newPictureUrl, customPictureUpdatedAt,
                createdAt);
    }

    public User withCustomPicture(Instant updatedAt) {
        return new User(id, provider, providerSubject, email, name, pictureUrl, updatedAt, createdAt);
    }

    public User withoutCustomPicture() {
        return withCustomPicture(null);
    }

    public boolean hasCustomPicture() {
        return customPictureUpdatedAt != null;
    }

    private static String validPictureUrl(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        String trimmed = url.trim();
        if (!trimmed.startsWith("https://") || trimmed.length() > MAX_PICTURE_URL_LENGTH) {
            throw new InvalidInputException("The picture must be an https address of at most " + MAX_PICTURE_URL_LENGTH + " characters");
        }
        return trimmed;
    }
}
