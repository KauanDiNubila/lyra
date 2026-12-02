package app.lyra.identity.application.service;

import app.lyra.identity.application.port.out.ProfilePictureRepository;
import app.lyra.identity.domain.ProfilePicture;
import app.lyra.shared.domain.UserId;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

class InMemoryProfilePictureRepository implements ProfilePictureRepository {

    private final Map<UserId, ProfilePicture> pictures = new HashMap<>();

    @Override
    public void save(UserId userId, ProfilePicture picture) {
        pictures.put(userId, picture);
    }

    @Override
    public Optional<ProfilePicture> find(UserId userId) {
        return Optional.ofNullable(pictures.get(userId));
    }

    @Override
    public void delete(UserId userId) {
        pictures.remove(userId);
    }
}
