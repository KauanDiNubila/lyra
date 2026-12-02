package app.lyra.identity.application.port.in;

import app.lyra.identity.domain.ProfilePicture;
import app.lyra.shared.domain.UserId;

public interface GetProfilePictureUseCase {

    ProfilePicture get(UserId userId);
}
