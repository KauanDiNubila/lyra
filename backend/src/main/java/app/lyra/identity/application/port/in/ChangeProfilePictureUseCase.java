package app.lyra.identity.application.port.in;

import app.lyra.shared.domain.UserId;

public interface ChangeProfilePictureUseCase {

    void change(UserId userId, byte[] content);

    void remove(UserId userId);
}
