package app.lyra.identity.adapter.in.web;

import app.lyra.identity.application.port.in.ChangeProfilePictureUseCase;
import app.lyra.identity.application.port.in.GetProfilePictureUseCase;
import app.lyra.identity.domain.ProfilePicture;
import app.lyra.shared.domain.UserId;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.time.Duration;

@RestController
@RequestMapping(ProfilePictureController.PATH)
@RequiredArgsConstructor
class ProfilePictureController {

    static final String PATH = "/api/me/picture";

    private final ChangeProfilePictureUseCase changePicture;
    private final GetProfilePictureUseCase getPicture;

    @GetMapping
    ResponseEntity<byte[]> picture(UserId userId) {
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePrivate().immutable())
                .body(getPicture.get(userId).content());
    }

    @PutMapping(consumes = MediaType.IMAGE_JPEG_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void change(UserId userId, HttpServletRequest request) throws IOException {
        changePicture.change(userId, request.getInputStream().readNBytes(ProfilePicture.MAX_BYTES + 1));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(UserId userId) {
        changePicture.remove(userId);
    }
}
