package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.AddMissingMeasuresUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodNotFoundException;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.ProductNotFoundException;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.ImportAlreadyRunningException;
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
import java.util.stream.Collectors;

import static app.lyra.plan.application.service.PlanTestData.targets;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

class ImportPlanServiceTest {

    private static final UserId USER = UserId.random();
    private static final Quantity HUNDRED_GRAMS = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
    private static final Quantity THIRTY_GRAMS = new Quantity(new BigDecimal("30"), MeasurementUnit.GRAM);
    private static final Nutrients NUTRIENTS = new Nutrients(new BigDecimal("120"), new BigDecimal("24"), new BigDecimal("3"),
            new BigDecimal("1.5"), null, new BigDecimal("50"));
    private static final Food RICE = new Food(UUID.randomUUID(), "Arroz, tipo 1, cozido", FoodSource.TACO, HUNDRED_GRAMS, NUTRIENTS, "3");
    private static final Food BISCUIT = new Food(UUID.randomUUID(), "Biscoito", FoodSource.OPEN_FOOD_FACTS, HUNDRED_GRAMS, NUTRIENTS,
            "7891000100103");
    private static final Food WHEY = Food.custom("Whey", THIRTY_GRAMS, NUTRIENTS);
    private static final Food WHOPPER = new Food(UUID.randomUUID(), "Whopper (Burger King)", FoodSource.CATALOG,
            new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION), NUTRIENTS, "bk-whopper");
    private static final PlanFileFood RICE_IN_FILE = new PlanFileFood.Taco(3, "Arroz, tipo 1, cozido");
    private static final PlanFileFood BISCUIT_IN_FILE = new PlanFileFood.Product("7891000100103", "Biscoito");
    private static final PlanFileFood WHEY_IN_FILE = new PlanFileFood.Custom("Whey", THIRTY_GRAMS, NUTRIENTS);
    private static final PlanFileFood WHOPPER_IN_FILE = new PlanFileFood.Catalog("bk-whopper", "Whopper (Burger King)");

    private final InMemoryPlanRepository repository = new InMemoryPlanRepository();
    private final Map<UUID, Food> knownFoods = new HashMap<>(Map.of(RICE.getId(), RICE, BISCUIT.getId(), BISCUIT, WHEY.getId(), WHEY,
            WHOPPER.getId(), WHOPPER));
    private final List<String> customFoodsAskedFor = new ArrayList<>();

    private final List<HouseholdMeasure> storedMeasures = new ArrayList<>(List.of(
            new HouseholdMeasure(UUID.randomUUID(), RICE.getId(), new Measure("escumadeira", "escumadeiras", new BigDecimal("85")), false)));
    private final FindMeasuresUseCase findMeasures = (userId, ids) -> storedMeasures.stream()
            .filter(measure -> ids.contains(measure.foodId()))
            .collect(Collectors.groupingBy(HouseholdMeasure::foodId));
    private final AddMissingMeasuresUseCase addMissingMeasures = (userId, candidates) -> {
        for (HouseholdMeasure candidate : candidates) {
            boolean exists = storedMeasures.stream().anyMatch(stored -> stored.foodId().equals(candidate.foodId())
                    && stored.measure().hasName(candidate.measure().name()));
            if (!exists) {
                storedMeasures.add(candidate);
            }
        }
    };
    private Runnable duringLookup = () -> {
    };

    private final ImportPlanService service = new ImportPlanService(
            number -> number == 3 ? Optional.of(RICE) : Optional.empty(),
            slug -> slug.equals("bk-whopper") ? Optional.of(WHOPPER) : Optional.empty(),
            (userId, code) -> {
                duringLookup.run();
                if (!code.equals("7891000100103")) {
                    throw ProductNotFoundException.missing(new Barcode(code));
                }
                return BISCUIT;
            },
            new ImportedPlanCreator((userId, candidates) -> {
                candidates.forEach(candidate -> customFoodsAskedFor.add(candidate.getName()));
                return candidates.stream().collect(Collectors.toMap(candidate -> candidate, candidate -> WHEY));
            }, addMissingMeasures, new CreatePlanService(repository, new PlanFoodChecker((userId, ids) -> {
                Map<UUID, Food> found = new HashMap<>();
                for (UUID id : ids) {
                    found.put(id, Optional.ofNullable(knownFoods.get(id)).orElseThrow(() -> new FoodNotFoundException(id)));
                }
                return found;
            }, findMeasures))));

    @Test
    void createsAnInactivePlanFindingEveryKindOfFoodOnce() {
        Quantity rice = new Quantity(new BigDecimal("320"), MeasurementUnit.GRAM);
        PlanFile file = file(
                new PlanFileMeal("Almoço", LocalTime.of(12, 30), List.of(new PlanFileItem(RICE_IN_FILE, rice,
                        List.of(new PlanFileAlternative(BISCUIT_IN_FILE, THIRTY_GRAMS),
                                new PlanFileAlternative(WHOPPER_IN_FILE, new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION))))), null),
                meal("Lanche", WHEY_IN_FILE),
                meal("Ceia", WHEY_IN_FILE));

        DietPlan plan = service.importPlan(USER, file);

        assertThat(plan.isActive()).isFalse();
        assertThat(repository.findById(USER, plan.getId())).contains(plan);
        assertThat(customFoodsAskedFor).containsExactly("Whey");
        PlannedItem lunch = plan.getMeals().getFirst().items().getFirst();
        assertThat(lunch.foodId()).isEqualTo(RICE.getId());
        assertThat(lunch.quantity()).isEqualTo(rice);
        assertThat(lunch.alternatives().getFirst().foodId()).isEqualTo(BISCUIT.getId());
        assertThat(lunch.alternatives().get(1).foodId()).isEqualTo(WHOPPER.getId());
        assertThat(plan.getMeals().get(1).items().getFirst().foodId()).isEqualTo(WHEY.getId());
        assertThat(plan.getMeals().get(2).items().getFirst().foodId()).isEqualTo(WHEY.getId());
        assertThat(plan.getMeals().getFirst().time()).isEqualTo(LocalTime.of(12, 30));
    }

    @Test
    void refusesATacoNumberThatDoesNotExistAndSavesNoPlan() {
        PlanFile file = file(meal("Lanche", new PlanFileFood.Taco(9999, "Inventado")));

        assertThatThrownBy(() -> service.importPlan(USER, file))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("There is no TACO food with the number 9999");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void refusesACatalogSlugThatDoesNotExist() {
        PlanFile file = file(meal("Lanche", new PlanFileFood.Catalog("bk-inventado", "Inventado")));

        assertThatThrownBy(() -> service.importPlan(USER, file))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("There is no catalog food with the slug bk-inventado");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void refusesABarcodeWithoutAProduct() {
        PlanFile file = file(meal("Lanche", new PlanFileFood.Product("7891000100110", "Sumiu")));

        assertThatThrownBy(() -> service.importPlan(USER, file))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Product not found: 7891000100110");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void refusesASecondImportOfTheSameUserOnlyWhileTheFirstRuns() {
        PlanFile withBarcode = file(meal("Lanche", BISCUIT_IN_FILE));
        PlanFile simple = file(meal("Lanche", RICE_IN_FILE));
        UserId other = UserId.random();
        duringLookup = () -> {
            assertThatThrownBy(() -> service.importPlan(USER, simple)).isInstanceOf(ImportAlreadyRunningException.class);
            service.importPlan(other, simple);
        };

        service.importPlan(USER, withBarcode);
        service.importPlan(USER, simple);

        assertThat(repository.findAll(USER)).hasSize(2);
        assertThat(repository.findAll(other)).hasSize(1);
    }

    @Test
    void anImportThatFailsDoesNotBlockTheNextOne() {
        PlanFile unknown = file(meal("Lanche", new PlanFileFood.Taco(9999, "Inventado")));
        assertThatThrownBy(() -> service.importPlan(USER, unknown)).isInstanceOf(InvalidInputException.class);

        service.importPlan(USER, file(meal("Lanche", RICE_IN_FILE)));

        assertThat(repository.findAll(USER)).hasSize(1);
    }

    @Test
    void keepsTheRulesOfANewPlan() {
        Quantity portions = new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION);
        PlanFile file = file(new PlanFileMeal("Almoço", null, List.of(new PlanFileItem(RICE_IN_FILE, portions, null)), null));

        assertThatThrownBy(() -> service.importPlan(USER, file))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Quantity of Arroz, tipo 1, cozido must be in GRAM");
        assertThat(repository.findAll(USER)).isEmpty();
    }

    @Test
    void addsTheMeasuresTheFoodsDoNotHaveAndKeepsTheOnesThatExist() {
        Measure scoopInFile = new Measure("Escumadeira", "escumadeiras", new BigDecimal("999"));
        Measure dose = new Measure("dosador", "dosadores", new BigDecimal("30"));
        PlanFileAlternative wheyInDoses = new PlanFileAlternative(WHEY_IN_FILE, THIRTY_GRAMS, dose);
        PlanFileItem riceInScoops = new PlanFileItem(RICE_IN_FILE, new Quantity(new BigDecimal("170"), MeasurementUnit.GRAM),
                scoopInFile, List.of(wheyInDoses));

        DietPlan plan = service.importPlan(USER, file(new PlanFileMeal("Almoço", null, List.of(riceInScoops), null)));

        PlannedItem saved = repository.findById(USER, plan.getId()).orElseThrow().getMeals().getFirst().items().getFirst();
        assertThat(saved.measure().amount()).isEqualByComparingTo("85");
        assertThat(saved.alternatives().getFirst().measure()).isEqualTo(dose);
        assertThat(storedMeasures).extracting(HouseholdMeasure::foodId, HouseholdMeasure::own)
                .containsExactly(tuple(RICE.getId(), false), tuple(WHEY.getId(), true));
    }

    @Test
    void countsWhatComesInTheFileInWholesAndHalves() {
        Measure scoop = new Measure("escumadeira", "escumadeiras", new BigDecimal("85"));
        Measure dose = new Measure("dosador", "dosadores", new BigDecimal("30"));
        PlanFileItem rice = new PlanFileItem(RICE_IN_FILE, HUNDRED_GRAMS, scoop,
                List.of(new PlanFileAlternative(WHEY_IN_FILE, HUNDRED_GRAMS, dose)));

        DietPlan plan = service.importPlan(USER, file(new PlanFileMeal("Almoço", null, List.of(rice), null)));

        PlannedItem saved = plan.getMeals().getFirst().items().getFirst();
        assertThat(saved.quantity().amount()).isEqualByComparingTo("85");
        assertThat(saved.alternatives().getFirst().quantity().amount()).isEqualByComparingTo("105");
    }

    @Test
    void keepsTheNotesOfEachMeal() {
        PlanFileMeal lunch = new PlanFileMeal("Almoço", null,
                List.of(new PlanFileItem(RICE_IN_FILE, THIRTY_GRAMS, List.of())), "Comer devagar");

        DietPlan plan = service.importPlan(USER, file(lunch));

        assertThat(plan.getMeals().getFirst().notes()).isEqualTo("Comer devagar");
    }

    private static PlanFileMeal meal(String name, PlanFileFood food) {
        return new PlanFileMeal(name, null, List.of(new PlanFileItem(food, THIRTY_GRAMS, List.of())), null);
    }

    private static PlanFile file(PlanFileMeal... meals) {
        return new PlanFile("Cutting", targets(), List.of(meals));
    }
}
