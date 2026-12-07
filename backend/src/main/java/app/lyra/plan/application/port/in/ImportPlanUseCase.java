package app.lyra.plan.application.port.in;

import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanFile;
import app.lyra.shared.domain.UserId;

public interface ImportPlanUseCase {

    DietPlan importPlan(UserId userId, PlanFile file);
}
