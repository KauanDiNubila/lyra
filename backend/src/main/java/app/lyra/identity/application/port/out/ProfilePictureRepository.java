package app.lyra.identity.application.port.out;

import app.lyra.identity.domain.ProfilePicture;
import app.lyra.shared.domain.UserId;

import java.util.Optional;

public interface ProfilePictureRepository {

    void save(UserId userId, ProfilePicture picture);

    Optional<ProfilePicture> find(UserId userId);

    void delete(UserId userId);
}
