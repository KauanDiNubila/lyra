package app.lyra.plan.application.service;

import app.lyra.food.domain.Measure;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static app.lyra.plan.application.service.PlanTestData.RICE;
import static app.lyra.plan.application.service.PlanTestData.lunchAndDinner;
import static app.lyra.plan.application.service.PlanTestData.meal;
import static app.lyra.plan.application.service.PlanTestData.riceInGrams;
import static app.lyra.plan.application.service.PlanTestData.riceInPortions;
import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ReplacePlanServiceTest {

    private static final UserId USER = UserId.random();

    private final InMemoryPlanRepository repository = new InMemoryPlanRepository();
    private final ReplacePlanService service = new ReplacePlanService(repository, new PlanFoodChecker((userId, ids) -> Map.of(RICE.getId(), RICE), PlanTestData.NO_MEASURES));

    @Test
    void replacesTheContentKeepingTheIdAndTheActiveState() {
        DietPlan active = DietPlan.create("Cutting", targets(), lunchAndDinner()).activated();
        repository.save(USER, active);

        DietPlan changed = service.replace(USER, active.getId(), "Bulking", targets(), List.of(meal("Lanche", riceInGrams("50"))), null);

        assertThat(changed.getId()).isEqualTo(active.getId());
        assertThat(changed.isActive()).isTrue();
        assertThat(changed.getName()).isEqualTo("Bulking");
        assertThat(repository.findById(USER, active.getId()).orElseThrow().getMeals()).extracting(PlannedMeal::name)
                .containsExactly("Lanche");
    }

    @Test
    void replacesThePeriod() {
        PlanPeriod week = new PlanPeriod(LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13));
        DietPlan plan = DietPlan.create("Cutting", targets(), lunchAndDinner()).withPeriod(week);
        repository.save(USER, plan);

        DietPlan withoutPeriod = service.replace(USER, plan.getId(), "Cutting", targets(), lunchAndDinner(), null);

        assertThat(withoutPeriod.getPeriod()).isNull();
        assertThat(repository.findById(USER, plan.getId()).orElseThrow().getPeriod()).isNull();
    }

    @Test
    void keepsAMeasureThePlanAlreadyHadAfterTheUserDeletedIt() {
        Measure stored = new Measure("colher de sopa", "colheres de sopa", new BigDecimal("25"));
        DietPlan plan = DietPlan.create("Cutting", targets(), List.of(meal("Almoço", riceIn(stored))));
        repository.save(USER, plan);
        Measure requested = new Measure("Colher de sopa", "colheres", new BigDecimal("99"));

        DietPlan changed = service.replace(USER, plan.getId(), "Bulking", targets(), List.of(meal("Almoço", riceIn(requested))), null);

        assertThat(changed.getMeals().getFirst().items().getFirst().measure()).isEqualTo(stored);
    }

    @Test
    void refusesAMeasureTheFoodDoesNotHaveAndThePlanNeverHad() {
        DietPlan plan = DietPlan.create("Cutting", targets(), lunchAndDinner());
        repository.save(USER, plan);
        UUID id = plan.getId();
        List<PlannedMeal> inCups = List.of(meal("Almoço", riceIn(new Measure("xícara", "xícaras", new BigDecimal("120")))));

        assertThatThrownBy(() -> service.replace(USER, id, "Cutting", targets(), inCups, null))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Arroz has no measure named xícara");
    }

    @Test
    void failsWhenThereIsNoPlanWithThatId() {
        UUID unknown = UUID.randomUUID();
        List<PlannedMeal> meals = lunchAndDinner();

        assertThatThrownBy(() -> service.replace(USER, unknown, "Cutting", targets(), meals, null))
                .isInstanceOf(PlanNotFoundException.class)
                .hasMessage("Plan not found: " + unknown);
    }

    @Test
    void keepsThePlanAsItWasWhenTheNewContentIsInvalid() {
        DietPlan plan = DietPlan.create("Cutting", targets(), lunchAndDinner());
        repository.save(USER, plan);
        UUID id = plan.getId();
        List<PlannedMeal> wrongUnit = List.of(meal("Almoço", riceInPortions("1")));

        assertThatThrownBy(() -> service.replace(USER, id, "Bulking", targets(), wrongUnit, null)).isInstanceOf(InvalidInputException.class);
        assertThat(repository.findById(USER, id).orElseThrow().getName()).isEqualTo("Cutting");
        assertThat(repository.findById(USER, id).orElseThrow().getMeals()).hasSize(2);
    }

    private static PlannedItem riceIn(Measure measure) {
        return new PlannedItem(RICE.getId(), riceInGrams("75").quantity(), measure, List.of());
    }
}
