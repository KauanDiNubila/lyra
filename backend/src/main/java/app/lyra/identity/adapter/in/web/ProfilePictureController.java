package app.lyra.identity.adapter.in.web;

import app.lyra.identity.application.port.in.ChangeProfilePictureUseCase;
import app.lyra.identity.application.port.in.GetProfilePictureUseCase;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/me/picture")
@RequiredArgsConstructor
class ProfilePictureController {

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
    void change(UserId userId, @RequestBody byte[] content) {
        changePicture.change(userId, content);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(UserId userId) {
        changePicture.remove(userId);
    }
}
