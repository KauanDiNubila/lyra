package app.lyra.identity.application.service;

import app.lyra.identity.application.port.in.ChangeProfilePictureUseCase;
import app.lyra.identity.application.port.out.ProfilePictureRepository;
import app.lyra.identity.application.port.out.UserRepository;
import app.lyra.identity.domain.ProfilePicture;
import app.lyra.identity.domain.User;
import app.lyra.identity.domain.UserNotFoundException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
class ChangeProfilePictureService implements ChangeProfilePictureUseCase {

    private final UserRepository userRepository;
    private final ProfilePictureRepository pictureRepository;

    @Override
    @Transactional
    public void change(UserId userId, byte[] content) {
        User user = find(userId);
        pictureRepository.save(userId, new ProfilePicture(content));
        userRepository.save(user.withCustomPicture(Instant.now()));
    }

    @Override
    @Transactional
    public void remove(UserId userId) {
        User user = find(userId);
        pictureRepository.delete(userId);
        userRepository.save(user.withoutCustomPicture());
    }

    private User find(UserId userId) {
        return userRepository.findById(userId).orElseThrow(() -> new UserNotFoundException(userId));
    }
}
