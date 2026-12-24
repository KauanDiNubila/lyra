package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.FoodNotFoundException;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static app.lyra.plan.application.service.PlanTestData.RICE;
import static app.lyra.plan.application.service.PlanTestData.SPOON;
import static app.lyra.plan.application.service.PlanTestData.lunchAndDinner;
import static app.lyra.plan.application.service.PlanTestData.meal;
import static app.lyra.plan.application.service.PlanTestData.riceInGrams;
import static app.lyra.plan.application.service.PlanTestData.riceInPortions;
import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CreatePlanServiceTest {

    private static final UserId USER = UserId.random();

    private final InMemoryPlanRepository repository = new InMemoryPlanRepository();

    private CreatePlanService serviceFinding(FindFoodsByIdsUseCase findFoods) {
        return new CreatePlanService(repository, new PlanFoodChecker(findFoods, PlanTestData.RICE_SPOON));
    }

    @Test
    void savesAnInactivePlanAndReturnsIt() {
        DietPlan plan = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE)).create(USER, "  Cutting ", targets(), lunchAndDinner(), null);

        assertThat(plan.getName()).isEqualTo("Cutting");
        assertThat(plan.isActive()).isFalse();
        assertThat(repository.findById(USER, plan.getId())).contains(plan);
    }

    @Test
    void savesThePeriodOfThePlan() {
        PlanPeriod week = new PlanPeriod(LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 13));

        DietPlan plan = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE)).create(USER, "Semana 3", targets(), lunchAndDinner(), week);

        assertThat(repository.findById(USER, plan.getId()).orElseThrow().getPeriod()).isEqualTo(week);
    }

    @Test
    void savesNothingWhenAFoodDoesNotExist() {
        FindFoodsByIdsUseCase unknownFood = (userId, ids) -> {
            throw new FoodNotFoundException(ids.iterator().next());
        };
        CreatePlanService service = serviceFinding(unknownFood);
        List<PlannedMeal> meals = lunchAndDinner();

        assertThatThrownBy(() -> service.create(USER, "Cutting", targets(), meals, null)).isInstanceOf(FoodNotFoundException.class);
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void savesNothingWhenTheUnitIsNotTheFoodUnit() {
        CreatePlanService service = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE));
        List<PlannedMeal> meals = List.of(meal("Almoço", riceInPortions("1")));

        assertThatThrownBy(() -> service.create(USER, "Cutting", targets(), meals, null))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Quantity of Arroz must be in GRAM");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void savesNothingWhenTheUnitOfAnAlternativeIsNotTheFoodUnit() {
        Food potato = Food.custom("Batata", new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM), RICE.getNutrients());
        PlannedAlternative inPortions = new PlannedAlternative(potato.getId(), new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION));
        PlannedItem rice = new PlannedItem(RICE.getId(), riceInGrams("150").quantity(), List.of(inPortions));
        CreatePlanService service = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE, potato.getId(), potato));
        List<PlannedMeal> meals = List.of(meal("Almoço", rice));

        assertThatThrownBy(() -> service.create(USER, "Cutting", targets(), meals, null))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Quantity of Batata must be in GRAM");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void savesTheAlternativesOfAnItem() {
        Food potato = Food.custom("Batata", new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM), RICE.getNutrients());
        PlannedAlternative alternative = new PlannedAlternative(potato.getId(), new Quantity(new BigDecimal("400"), MeasurementUnit.GRAM));
        PlannedItem rice = new PlannedItem(RICE.getId(), riceInGrams("150").quantity(), List.of(alternative));
        CreatePlanService service = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE, potato.getId(), potato));

        DietPlan plan = service.create(USER, "Cutting", targets(), List.of(meal("Almoço", rice)), null);

        assertThat(repository.findById(USER, plan.getId()).orElseThrow().getMeals().getFirst().items().getFirst().alternatives())
                .containsExactly(alternative);
    }

    @Test
    void savesTheStoredValueOfTheMeasureChosenByName() {
        Measure outdated = new Measure("Colher de Sopa", "colheres", new BigDecimal("99"));
        Food potato = Food.custom("Batata", new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM), RICE.getNutrients());
        PlannedAlternative noMeasure = new PlannedAlternative(potato.getId(), new Quantity(new BigDecimal("400"), MeasurementUnit.GRAM));
        PlannedItem rice = new PlannedItem(RICE.getId(), riceInGrams("75").quantity(), outdated, List.of(noMeasure));
        CreatePlanService service = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE, potato.getId(), potato));

        DietPlan plan = service.create(USER, "Cutting", targets(), List.of(meal("Almoço", rice)), null);

        PlannedItem saved = repository.findById(USER, plan.getId()).orElseThrow().getMeals().getFirst().items().getFirst();
        assertThat(saved.measure()).isEqualTo(SPOON);
        assertThat(saved.alternatives().getFirst().measure()).isNull();
    }

    @Test
    void keepsTheCountWhenTheMeasureCameWithAnotherWeight() {
        Measure lighterSpoon = new Measure(SPOON.name(), SPOON.pluralName(), new BigDecimal("10"));
        PlannedItem threeSpoons = new PlannedItem(RICE.getId(), riceInGrams("30").quantity(), lighterSpoon, List.of());
        CreatePlanService service = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE));

        DietPlan plan = service.create(USER, "Cutting", targets(), List.of(meal("Almoço", threeSpoons)), null);

        BigDecimal grams = plan.getMeals().getFirst().items().getFirst().quantity().amount();
        assertThat(grams).isEqualByComparingTo(SPOON.amount().multiply(BigDecimal.valueOf(3)));
    }

    @Test
    void countsTheQuantityInWholesAndHalvesOfTheStoredMeasure() {
        PlannedItem rice = new PlannedItem(RICE.getId(), riceInGrams("55").quantity(), SPOON, List.of());
        CreatePlanService service = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE));

        DietPlan plan = service.create(USER, "Cutting", targets(), List.of(meal("Almoço", rice)), null);

        BigDecimal spoons = plan.getMeals().getFirst().items().getFirst().quantity().amount().divide(SPOON.amount());
        assertThat(spoons).isEqualByComparingTo("2");
    }

    @Test
    void savesNothingWhenTheFoodHasNoMeasureWithThatName() {
        Food potato = Food.custom("Batata", new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM), RICE.getNutrients());
        PlannedAlternative inSlices = new PlannedAlternative(potato.getId(), new Quantity(new BigDecimal("400"), MeasurementUnit.GRAM), SPOON);
        PlannedItem rice = new PlannedItem(RICE.getId(), riceInGrams("75").quantity(), SPOON, List.of(inSlices));
        CreatePlanService service = serviceFinding((userId, ids) -> Map.of(RICE.getId(), RICE, potato.getId(), potato));
        List<PlannedMeal> meals = List.of(meal("Almoço", rice));

        assertThatThrownBy(() -> service.create(USER, "Cutting", targets(), meals, null))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Batata has no measure named colher de sopa");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void rejectsAnInvalidPlanBeforeLookingUpAnyFood() {
        List<Collection<UUID>> requests = new ArrayList<>();
        CreatePlanService service = serviceFinding((userId, ids) -> {
            requests.add(ids);
            return Map.of(RICE.getId(), RICE);
        });

        assertThatThrownBy(() -> service.create(USER, "Cutting", targets(), List.of(), null)).isInstanceOf(InvalidInputException.class);
        assertThat(requests).isEmpty();
    }

    @Test
    void asksForAllTheFoodsOfThePlanInOneCallWithoutRepeatingIds() {
        List<Collection<UUID>> requests = new ArrayList<>();
        CreatePlanService service = serviceFinding((userId, ids) -> {
            requests.add(ids);
            return Map.of(RICE.getId(), RICE);
        });

        service.create(USER, "Cutting", targets(), List.of(
                meal("Almoço", riceInGrams("150"), riceInGrams("50")),
                meal("Jantar", riceInGrams("100"))), null);

        assertThat(requests).hasSize(1);
        assertThat(requests.getFirst()).containsExactly(RICE.getId());
    }
}
