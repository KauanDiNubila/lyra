package app.lyra.identity.domain;

import app.lyra.shared.domain.NotFoundException;
import app.lyra.shared.domain.UserId;

public class ProfilePictureNotFoundException extends NotFoundException {

    public ProfilePictureNotFoundException(UserId id) {
        super("Profile picture not found for user: " + id);
    }
}
