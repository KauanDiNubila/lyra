package app.lyra.identity.application.service;

import app.lyra.identity.application.port.in.GetProfilePictureUseCase;
import app.lyra.identity.application.port.out.ProfilePictureRepository;
import app.lyra.identity.domain.ProfilePicture;
import app.lyra.identity.domain.ProfilePictureNotFoundException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class GetProfilePictureService implements GetProfilePictureUseCase {

    private final ProfilePictureRepository pictureRepository;

    @Override
    public ProfilePicture get(UserId userId) {
        return pictureRepository.find(userId).orElseThrow(() -> new ProfilePictureNotFoundException(userId));
    }
}
