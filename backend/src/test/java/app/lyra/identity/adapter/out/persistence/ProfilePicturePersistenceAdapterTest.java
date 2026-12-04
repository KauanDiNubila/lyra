package app.lyra.identity.adapter.out.persistence;

import app.lyra.TestcontainersConfiguration;
import app.lyra.identity.application.port.out.ProfilePictureRepository;
import app.lyra.identity.application.port.out.ProfilePictureRepositoryContract;
import app.lyra.identity.domain.AuthProvider;
import app.lyra.identity.domain.User;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({TestcontainersConfiguration.class, ProfilePicturePersistenceAdapter.class, UserPersistenceAdapter.class})
class ProfilePicturePersistenceAdapterTest implements ProfilePictureRepositoryContract {

    @Autowired
    private ProfilePicturePersistenceAdapter adapter;

    @Autowired
    private UserPersistenceAdapter users;

    @Autowired
    private JdbcClient jdbc;

    @Override
    public ProfilePictureRepository repository() {
        return adapter;
    }

    @Override
    public UserId existingUser() {
        User user = User.create(AuthProvider.GOOGLE, "sub-" + UserId.random(), "ana@example.com", "Ana");
        users.save(user);
        return user.getId();
    }

    @AfterEach
    void removeWhatTheTestCreated() {
        jdbc.sql("delete from app_user").update();
    }
}
