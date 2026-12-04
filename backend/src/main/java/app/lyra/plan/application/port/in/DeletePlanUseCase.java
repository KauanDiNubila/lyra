package app.lyra.plan.application.port.in;

import app.lyra.shared.domain.UserId;

import java.util.UUID;

public interface DeletePlanUseCase {

    void delete(UserId userId, UUID id);
}
