package app.lyra.identity.application.service;

import app.lyra.identity.application.port.out.ProfilePictureRepository;
import app.lyra.identity.application.port.out.ProfilePictureRepositoryContract;
import app.lyra.shared.domain.UserId;

class InMemoryProfilePictureRepositoryTest implements ProfilePictureRepositoryContract {

    private final InMemoryProfilePictureRepository repository = new InMemoryProfilePictureRepository();

    @Override
    public ProfilePictureRepository repository() {
        return repository;
    }

    @Override
    public UserId existingUser() {
        return UserId.random();
    }
}
