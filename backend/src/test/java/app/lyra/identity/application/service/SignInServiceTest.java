package app.lyra.identity.application.service;

import app.lyra.identity.application.port.in.SignInUseCase.SignInCommand;
import app.lyra.identity.domain.AuthProvider;
import app.lyra.identity.domain.User;
import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SignInServiceTest {

    private final InMemoryUserRepository repository = new InMemoryUserRepository();
    private final SignInService service = new SignInService(repository);

    @Test
    void createsTheUserOnTheFirstSignIn() {
        User user = service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana", null));

        assertThat(user.getEmail()).isEqualTo("ana@example.com");
        assertThat(repository.findById(user.getId())).contains(user);
        assertThat(repository.count()).isEqualTo(1);
    }

    @Test
    void findsTheSameUserOnTheNextSignIns() {
        User first = service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana", null));

        User second = service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana", null));

        assertThat(second.getId()).isEqualTo(first.getId());
        assertThat(repository.count()).isEqualTo(1);
    }

    @Test
    void keepsTheEmailAndTheNameUpToDate() {
        User first = service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana", null));

        User second = service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana.souza@example.com", "Ana Souza", null));

        assertThat(second.getId()).isEqualTo(first.getId());
        assertThat(repository.findById(first.getId()).orElseThrow().getEmail()).isEqualTo("ana.souza@example.com");
        assertThat(repository.findById(first.getId()).orElseThrow().getName()).isEqualTo("Ana Souza");
    }

    @Test
    void differentSubjectsAreDifferentUsers() {
        User first = service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana", null));

        User second = service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-2", "ana2@example.com", "Ana", null));

        assertThat(second.getId()).isNotEqualTo(first.getId());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void savesNothingWhenTheProfileIsInvalid() {
        SignInCommand command = new SignInCommand(AuthProvider.GOOGLE, "sub-1", " ", "Ana", null);

        assertThatThrownBy(() -> service.signIn(command)).isInstanceOf(InvalidInputException.class);
        assertThat(repository.count()).isZero();
    }

    @Test
    void keepsThePictureGoogleSentAndFollowsItOnTheNextSignIns() {
        String first = "https://lh3.googleusercontent.com/a/first";
        String second = "https://lh3.googleusercontent.com/a/second";

        User created = service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana", first));
        assertThat(repository.findById(created.getId()).orElseThrow().getAvatar().googleUrl()).isEqualTo(first);

        service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana", second));
        assertThat(repository.findById(created.getId()).orElseThrow().getAvatar().googleUrl()).isEqualTo(second);

        service.signIn(new SignInCommand(AuthProvider.GOOGLE, "sub-1", "ana@example.com", "Ana", null));
        assertThat(repository.findById(created.getId()).orElseThrow().getAvatar().googleUrl()).isNull();
    }
}
