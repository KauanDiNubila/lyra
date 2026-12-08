package app.lyra.food.application.port.in;

import app.lyra.shared.domain.UserId;

import java.util.UUID;

public interface RemoveMeasureUseCase {

    void remove(UserId userId, UUID foodId, UUID measureId);
}
