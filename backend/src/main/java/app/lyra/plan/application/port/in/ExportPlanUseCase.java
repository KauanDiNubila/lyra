package app.lyra.plan.application.port.in;

import app.lyra.plan.domain.PlanFile;
import app.lyra.shared.domain.UserId;

import java.util.UUID;

public interface ExportPlanUseCase {

    PlanFile export(UserId userId, UUID id);
}
