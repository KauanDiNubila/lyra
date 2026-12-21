package app.lyra.plan.application.service;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanFile;
import app.lyra.plan.domain.PlanFileAlternative;
import app.lyra.plan.domain.PlanFileFood;
import app.lyra.plan.domain.PlanFileItem;
import app.lyra.plan.domain.PlanFileMeal;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExportPlanServiceTest {

    private static final UserId USER = UserId.random();
    private static final Quantity HUNDRED_GRAMS = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
    private static final Nutrients NUTRIENTS = new Nutrients(new BigDecimal("120"), new BigDecimal("24"), new BigDecimal("3"),
            new BigDecimal("1.5"), null, new BigDecimal("50"));
    private static final Food RICE = new Food(UUID.randomUUID(), "Arroz, tipo 1, cozido", FoodSource.TACO, HUNDRED_GRAMS, NUTRIENTS, "3");
    private static final Food BISCUIT = new Food(UUID.randomUUID(), "Biscoito", FoodSource.OPEN_FOOD_FACTS, HUNDRED_GRAMS, NUTRIENTS,
            "7891000100103");
    private static final Food WHOPPER = new Food(UUID.randomUUID(), "Whopper (Burger King)", FoodSource.CATALOG,
            new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION), NUTRIENTS, "bk-whopper");
    private static final Food WHEY = Food.custom("Whey", new Quantity(new BigDecimal("30"), MeasurementUnit.GRAM), NUTRIENTS);

    private final InMemoryPlanRepository repository = new InMemoryPlanRepository();
    private final ExportPlanService service = new ExportPlanService(repository,
            (userId, ids) -> Map.of(RICE.getId(), RICE, BISCUIT.getId(), BISCUIT, WHOPPER.getId(), WHOPPER, WHEY.getId(), WHEY));

    @Test
    void writesEachFoodAsItsSourceKnowsIt() {
        Quantity rice = new Quantity(new BigDecimal("320"), MeasurementUnit.GRAM);
        Quantity biscuit = new Quantity(new BigDecimal("40"), MeasurementUnit.GRAM);
        Quantity whey = new Quantity(new BigDecimal("30"), MeasurementUnit.GRAM);
        Quantity oneWhopper = new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION);
        DietPlan plan = DietPlan.create("Cutting", targets(), List.of(
                new PlannedMeal("Almoço", LocalTime.of(12, 30), List.of(
                        new PlannedItem(RICE.getId(), rice, List.of(new PlannedAlternative(BISCUIT.getId(), biscuit),
                                new PlannedAlternative(WHOPPER.getId(), oneWhopper)))), null),
                new PlannedMeal("Lanche", null, List.of(new PlannedItem(WHEY.getId(), whey)), "Depois do treino")));
        repository.save(USER, plan);

        PlanFile file = service.export(USER, plan.getId());

        assertThat(file.name()).isEqualTo("Cutting");
        assertThat(file.targets()).isEqualTo(targets());
        assertThat(file.meals()).containsExactly(
                new PlanFileMeal("Almoço", LocalTime.of(12, 30), List.of(new PlanFileItem(
                        new PlanFileFood.Taco(3, "Arroz, tipo 1, cozido"), rice,
                        List.of(new PlanFileAlternative(new PlanFileFood.Product("7891000100103", "Biscoito"), biscuit),
                                new PlanFileAlternative(new PlanFileFood.Catalog("bk-whopper", "Whopper (Burger King)"), oneWhopper)))), null),
                new PlanFileMeal("Lanche", null, List.of(new PlanFileItem(
                        new PlanFileFood.Custom("Whey", WHEY.getReferenceAmount(), NUTRIENTS), whey, List.of())), "Depois do treino"));
    }

    @Test
    void writesTheMeasureOfEachItemAndAlternative() {
        Measure scoop = new Measure("escumadeira", "escumadeiras", new BigDecimal("85"));
        Measure dose = new Measure("dosador", "dosadores", new BigDecimal("30"));
        Quantity grams = new Quantity(new BigDecimal("170"), MeasurementUnit.GRAM);
        DietPlan plan = DietPlan.create("Cutting", targets(), List.of(new PlannedMeal("Almoço", null, List.of(
                new PlannedItem(RICE.getId(), grams, scoop, List.of(new PlannedAlternative(WHEY.getId(), grams, dose)))), null)));
        repository.save(USER, plan);

        PlanFileItem item = service.export(USER, plan.getId()).meals().getFirst().items().getFirst();

        assertThat(item.measure()).isEqualTo(scoop);
        assertThat(item.alternatives().getFirst().measure()).isEqualTo(dose);
    }

    @Test
    void failsForAPlanThatDoesNotExist() {
        UUID unknown = UUID.randomUUID();

        assertThatThrownBy(() -> service.export(USER, unknown)).isInstanceOf(PlanNotFoundException.class);
    }
}
