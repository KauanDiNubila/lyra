package app.lyra.plan.application.service;

import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static app.lyra.plan.application.service.PlanTestData.lunchAndDinner;
import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DeletePlanServiceTest {

    private static final UserId USER = UserId.random();

    private final InMemoryPlanRepository repository = new InMemoryPlanRepository();
    private final DeletePlanService service = new DeletePlanService(repository);

    @Test
    void deletesThePlanAndKeepsTheOthers() {
        DietPlan cutting = DietPlan.create("Cutting", targets(), lunchAndDinner());
        DietPlan bulking = DietPlan.create("Bulking", targets(), lunchAndDinner());
        repository.save(USER, cutting);
        repository.save(USER, bulking);

        service.delete(USER, cutting.getId());

        assertThat(repository.findAll(USER)).containsExactly(bulking);
    }

    @Test
    void deletesTheActivePlanAndLeavesNoneActive() {
        DietPlan active = DietPlan.create("Cutting", targets(), lunchAndDinner()).activated();
        repository.save(USER, active);

        service.delete(USER, active.getId());

        assertThat(repository.findActive(USER)).isEmpty();
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void failsWhenThereIsNoPlanWithThatId() {
        UUID unknown = UUID.randomUUID();

        assertThatThrownBy(() -> service.delete(USER, unknown))
                .isInstanceOf(PlanNotFoundException.class)
                .hasMessage("Plan not found: " + unknown);
    }

    @Test
    void failsAndKeepsThePlanWhenItBelongsToAnotherUser() {
        UserId other = UserId.random();
        DietPlan plan = DietPlan.create("Cutting", targets(), lunchAndDinner());
        repository.save(other, plan);

        assertThatThrownBy(() -> service.delete(USER, plan.getId())).isInstanceOf(PlanNotFoundException.class);

        assertThat(repository.findById(other, plan.getId())).isPresent();
    }
}
