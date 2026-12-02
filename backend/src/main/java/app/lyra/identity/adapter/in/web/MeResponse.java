package app.lyra.identity.adapter.in.web;

import app.lyra.identity.domain.User;

import java.util.UUID;

record MeResponse(UUID id, String email, String name, String pictureUrl, boolean hasCustomPicture) {

    static MeResponse from(User user) {
        String pictureUrl = user.hasCustomPicture()
                ? ProfilePictureController.PATH + "?v=" + user.getCustomPictureUpdatedAt().toEpochMilli()
                : user.getPictureUrl();
        return new MeResponse(user.getId().value(), user.getEmail(), user.getName(), pictureUrl, user.hasCustomPicture());
    }
}
