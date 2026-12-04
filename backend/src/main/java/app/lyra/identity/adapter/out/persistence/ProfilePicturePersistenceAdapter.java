package app.lyra.identity.adapter.out.persistence;

import app.lyra.identity.application.port.out.ProfilePictureRepository;
import app.lyra.identity.domain.ProfilePicture;
import app.lyra.shared.domain.UserId;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Component
@RequiredArgsConstructor
class ProfilePicturePersistenceAdapter implements ProfilePictureRepository {

    private final EntityManager entityManager;

    @Override
    @Transactional
    public void save(UserId userId, ProfilePicture picture) {
        UserPictureJpaEntity entity = new UserPictureJpaEntity();
        entity.setUserId(userId.value());
        entity.setContent(picture.content());
        entityManager.merge(entity);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<ProfilePicture> find(UserId userId) {
        return Optional.ofNullable(entityManager.find(UserPictureJpaEntity.class, userId.value()))
                .map(entity -> new ProfilePicture(entity.getContent()));
    }

    @Override
    @Transactional
    public void delete(UserId userId) {
        entityManager.createQuery("delete from UserPictureJpaEntity p where p.userId = :id")
                .setParameter("id", userId.value())
                .executeUpdate();
    }
}
