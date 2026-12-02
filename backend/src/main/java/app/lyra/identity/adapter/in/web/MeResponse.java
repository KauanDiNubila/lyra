package app.lyra.identity.adapter.in.web;

import app.lyra.identity.domain.Avatar;
import app.lyra.identity.domain.User;

import java.util.UUID;

record MeResponse(UUID id, String email, String name, String pictureUrl, boolean hasCustomPicture) {

    static MeResponse from(User user) {
        Avatar avatar = user.getAvatar();
        String pictureUrl = avatar.hasCustomPicture()
                ? ProfilePictureController.PATH + "?v=" + avatar.customPictureUpdatedAt().toEpochMilli()
                : avatar.googleUrl();
        return new MeResponse(user.getId().value(), user.getEmail(), user.getName(), pictureUrl, avatar.hasCustomPicture());
    }
}
