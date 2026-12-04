package app.lyra.identity.application.port.in;

import app.lyra.identity.domain.ProfilePicture;
import app.lyra.shared.domain.UserId;

public interface ChangeProfilePictureUseCase {

    void change(UserId userId, ProfilePicture picture);

    void remove(UserId userId);
}
