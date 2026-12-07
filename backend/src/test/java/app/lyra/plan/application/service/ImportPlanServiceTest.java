package app.lyra.plan.application.service;

import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodNotFoundException;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.ProductNotFoundException;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanFile;
import app.lyra.plan.domain.PlanFileAlternative;
import app.lyra.plan.domain.PlanFileFood;
import app.lyra.plan.domain.PlanFileItem;
import app.lyra.plan.domain.PlanFileMeal;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ImportPlanServiceTest {

    private static final UserId USER = UserId.random();
    private static final Quantity HUNDRED_GRAMS = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
    private static final Quantity THIRTY_GRAMS = new Quantity(new BigDecimal("30"), MeasurementUnit.GRAM);
    private static final Nutrients NUTRIENTS = new Nutrients(new BigDecimal("120"), new BigDecimal("24"), new BigDecimal("3"),
            new BigDecimal("1.5"), null, new BigDecimal("50"));
    private static final Food RICE = new Food(UUID.randomUUID(), "Arroz, tipo 1, cozido", FoodSource.TACO, HUNDRED_GRAMS, NUTRIENTS, "3");
    private static final Food BISCUIT = new Food(UUID.randomUUID(), "Biscoito", FoodSource.OPEN_FOOD_FACTS, HUNDRED_GRAMS, NUTRIENTS,
            "7891000100103");
    private static final PlanFileFood RICE_IN_FILE = PlanFileFood.taco(3, "Arroz, tipo 1, cozido");
    private static final PlanFileFood BISCUIT_IN_FILE = PlanFileFood.product("7891000100103", "Biscoito");
    private static final PlanFileFood WHEY_IN_FILE = PlanFileFood.custom(" Whey ", THIRTY_GRAMS, NUTRIENTS);

    private final InMemoryPlanRepository repository = new InMemoryPlanRepository();
    private final Map<UUID, Food> knownFoods = new HashMap<>(Map.of(RICE.getId(), RICE, BISCUIT.getId(), BISCUIT));
    private final List<Food> customFoods = new ArrayList<>();
    private final List<Food> created = new ArrayList<>();

    private final ImportPlanService service = new ImportPlanService(
            number -> number == 3 ? Optional.of(RICE) : Optional.empty(),
            (userId, code) -> {
                if (!code.equals("7891000100103")) {
                    throw ProductNotFoundException.missing(new Barcode(code));
                }
                return BISCUIT;
            },
            userId -> List.copyOf(customFoods),
            (userId, name, referenceAmount, nutrients) -> {
                Food food = Food.custom(name, referenceAmount, nutrients);
                created.add(food);
                knownFoods.put(food.getId(), food);
                return food;
            },
            new CreatePlanService(repository, new PlanFoodChecker((userId, ids) -> {
                Map<UUID, Food> found = new HashMap<>();
                for (UUID id : ids) {
                    Food food = Optional.ofNullable(knownFoods.get(id)).orElseThrow(() -> new FoodNotFoundException(id));
                    found.put(id, food);
                }
                return found;
            })));

    @Test
    void createsAnInactivePlanFindingEveryKindOfFoodAndCreatingNewCustomFoodsOnce() {
        Quantity rice = new Quantity(new BigDecimal("320"), MeasurementUnit.GRAM);
        PlanFile file = file(
                new PlanFileMeal("Almoço", LocalTime.of(12, 30), List.of(new PlanFileItem(RICE_IN_FILE, rice,
                        List.of(new PlanFileAlternative(BISCUIT_IN_FILE, THIRTY_GRAMS))))),
                new PlanFileMeal("Lanche", null, List.of(new PlanFileItem(WHEY_IN_FILE, THIRTY_GRAMS, null))),
                new PlanFileMeal("Ceia", null, List.of(new PlanFileItem(WHEY_IN_FILE, THIRTY_GRAMS, null))));

        DietPlan plan = service.importPlan(USER, file);

        assertThat(plan.isActive()).isFalse();
        assertThat(repository.findById(USER, plan.getId())).contains(plan);
        assertThat(created).hasSize(1);
        Food whey = created.getFirst();
        assertThat(whey.getName()).isEqualTo("Whey");
        PlannedItem lunch = plan.getMeals().getFirst().items().getFirst();
        assertThat(lunch.foodId()).isEqualTo(RICE.getId());
        assertThat(lunch.quantity()).isEqualTo(rice);
        assertThat(lunch.alternatives().getFirst().foodId()).isEqualTo(BISCUIT.getId());
        assertThat(plan.getMeals().get(1).items().getFirst().foodId()).isEqualTo(whey.getId());
        assertThat(plan.getMeals().get(2).items().getFirst().foodId()).isEqualTo(whey.getId());
        assertThat(plan.getMeals().getFirst().time()).isEqualTo(LocalTime.of(12, 30));
    }

    @Test
    void reusesACustomFoodOfTheUserWithTheSameNameAmountAndNutrients() {
        Nutrients sameWithOtherScale = new Nutrients(new BigDecimal("120.00"), new BigDecimal("24"), new BigDecimal("3.0"),
                new BigDecimal("1.50"), null, new BigDecimal("50"));
        Food existing = Food.custom("Whey", new Quantity(new BigDecimal("30.0"), MeasurementUnit.GRAM), sameWithOtherScale);
        customFoods.add(existing);
        knownFoods.put(existing.getId(), existing);

        DietPlan plan = service.importPlan(USER, file(snack(WHEY_IN_FILE)));

        assertThat(created).isEmpty();
        assertThat(plan.getMeals().getFirst().items().getFirst().foodId()).isEqualTo(existing.getId());
    }

    @Test
    void createsACustomFoodWhenTheUserHasOneWithTheSameNameButOtherValues() {
        List<Food> others = List.of(
                whey("121", "24", "3", "1.5", null, "50"),
                whey("120", "25", "3", "1.5", null, "50"),
                whey("120", "24", "4", "1.5", null, "50"),
                whey("120", "24", "3", "2", null, "50"),
                whey("120", "24", "3", "1.5", "1", "50"),
                whey("120", "24", "3", "1.5", null, "51"),
                whey("120", "24", "3", "1.5", null, null),
                Food.custom("Whey", new Quantity(new BigDecimal("30"), MeasurementUnit.MILLILITER), NUTRIENTS),
                Food.custom("Whey", new Quantity(new BigDecimal("25"), MeasurementUnit.GRAM), NUTRIENTS),
                Food.custom("Whey isolado", THIRTY_GRAMS, NUTRIENTS));
        customFoods.addAll(others);

        service.importPlan(USER, file(snack(WHEY_IN_FILE)));

        assertThat(created).hasSize(1);
    }

    @Test
    void createsACustomFoodWhenTheFileKnowsANutrientTheUsersFoodDoesNot() {
        customFoods.add(whey("120", "24", "3", "1.5", null, "50"));
        PlanFileFood withFiber = PlanFileFood.custom("Whey", THIRTY_GRAMS, new Nutrients(new BigDecimal("120"), new BigDecimal("24"),
                new BigDecimal("3"), new BigDecimal("1.5"), BigDecimal.ONE, new BigDecimal("50")));

        service.importPlan(USER, file(snack(withFiber)));

        assertThat(created).hasSize(1);
    }

    @Test
    void refusesATacoNumberThatDoesNotExistAndSavesNoPlan() {
        PlanFile file = file(snack(PlanFileFood.taco(9999, "Inventado")));

        assertThatThrownBy(() -> service.importPlan(USER, file))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("There is no TACO food with the number 9999");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void refusesABarcodeWithoutAProduct() {
        PlanFile file = file(snack(PlanFileFood.product("7891000100110", "Sumiu")));

        assertThatThrownBy(() -> service.importPlan(USER, file))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Product not found: 7891000100110");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void keepsTheRulesOfANewPlan() {
        Quantity portions = new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION);
        PlanFile file = file(new PlanFileMeal("Almoço", null, List.of(new PlanFileItem(RICE_IN_FILE, portions, null))));

        assertThatThrownBy(() -> service.importPlan(USER, file))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Quantity of Arroz, tipo 1, cozido must be in GRAM");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    private static Food whey(String kcal, String protein, String carbohydrate, String fat, String fiber, String sodium) {
        return Food.custom("Whey", THIRTY_GRAMS, new Nutrients(new BigDecimal(kcal), new BigDecimal(protein), new BigDecimal(carbohydrate),
                new BigDecimal(fat), fiber == null ? null : new BigDecimal(fiber), sodium == null ? null : new BigDecimal(sodium)));
    }

    private static PlanFileMeal snack(PlanFileFood food) {
        return new PlanFileMeal("Lanche", null, List.of(new PlanFileItem(food, THIRTY_GRAMS, null)));
    }

    private static PlanFile file(PlanFileMeal... meals) {
        return new PlanFile("Cutting", targets(), List.of(meals));
    }
}
