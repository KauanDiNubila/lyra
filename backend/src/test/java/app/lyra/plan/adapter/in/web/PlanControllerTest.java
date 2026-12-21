package app.lyra.plan.adapter.in.web;

import app.lyra.SignedInControllerTest;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodNotFoundException;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.application.port.in.ActivatePlanUseCase;
import app.lyra.plan.application.port.in.DeletePlanUseCase;
import app.lyra.plan.application.port.in.CreatePlanUseCase;
import app.lyra.plan.application.port.in.ExportPlanUseCase;
import app.lyra.plan.application.port.in.GetPlanUseCase;
import app.lyra.plan.application.port.in.ImportPlanUseCase;
import app.lyra.plan.application.port.in.ListPlansUseCase;
import app.lyra.plan.application.port.in.ReplacePlanUseCase;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanFile;
import app.lyra.plan.domain.PlanFileAlternative;
import app.lyra.plan.domain.PlanFileFood;
import app.lyra.plan.domain.PlanFileItem;
import app.lyra.plan.domain.PlanFileMeal;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PlanController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({PlanControllerTest.FakeUseCases.class, PlanResponseFactory.class})
class PlanControllerTest extends SignedInControllerTest {

    private static final UUID RICE_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID PLAN_ID = UUID.fromString("00000000-0000-0000-0000-0000000000b1");
    private static final Quantity HUNDRED_GRAMS = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
    private static final Food RICE = new Food(RICE_ID, "Arroz, tipo 1, cozido", FoodSource.TACO, HUNDRED_GRAMS,
            new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));
    private static final DailyTargets TARGETS = new DailyTargets(new BigDecimal("2000"), new BigDecimal("140"),
            new BigDecimal("200"), new BigDecimal("60"));
    private static final DietPlan PLAN = new DietPlan(PLAN_ID, "Cutting", TARGETS, List.of(
            new PlannedMeal("Almoço", LocalTime.of(12, 30), List.of(
                    new PlannedItem(RICE_ID, new Quantity(new BigDecimal("150"), MeasurementUnit.GRAM)),
                    new PlannedItem(RICE_ID, new Quantity(new BigDecimal("50"), MeasurementUnit.GRAM))), null),
            new PlannedMeal("Jantar", null, List.of(
                    new PlannedItem(RICE_ID, new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM))), null)), false, null);

    private static final List<PlanFile> IMPORTED = new ArrayList<>();
    private static final PlanFile FILE = new PlanFile("Cutting", TARGETS, List.of(
            new PlanFileMeal("Almoço", LocalTime.of(12, 30), List.of(
                    new PlanFileItem(new PlanFileFood.Taco(3, "Arroz, tipo 1, cozido"), new Quantity(new BigDecimal("320"), MeasurementUnit.GRAM),
                            List.of(new PlanFileAlternative(new PlanFileFood.Product("7891000100103", "Biscoito"),
                                            new Quantity(new BigDecimal("40"), MeasurementUnit.GRAM)),
                                    new PlanFileAlternative(new PlanFileFood.Catalog("bk-whopper", "Whopper (Burger King)"),
                                            new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION)))),
                    new PlanFileItem(new PlanFileFood.Custom("Whey", new Quantity(new BigDecimal("30"), MeasurementUnit.GRAM),
                            new Nutrients(new BigDecimal("120"), new BigDecimal("24"), new BigDecimal("3"), new BigDecimal("1.5"),
                                    null, new BigDecimal("50"))),
                            new Quantity(new BigDecimal("30"), MeasurementUnit.GRAM), List.of())), null)));

    private static final String VALID_FILE = """
            {"version": 1, "name": "Importado",
             "targets": {"kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60},
             "meals": [{"name": "Almoço", "time": "12:30",
                        "items": [{"food": {"taco": 3, "name": "Arroz"},
                                   "quantity": {"amount": 320, "unit": "GRAM"},
                                   "measure": {"name": "escumadeira", "pluralName": "escumadeiras", "amount": 85},
                                   "alternatives": [{"food": {"barcode": "7891000100103"},
                                                     "quantity": {"amount": 40, "unit": "GRAM"},
                                                     "measure": {"name": "pacote", "pluralName": "pacotes", "amount": 40}},
                                                    {"food": {"catalog": "bk-whopper"},
                                                     "quantity": {"amount": 1, "unit": "PORTION"}}]},
                                  {"food": {"name": "Whey", "referenceAmount": {"amount": 30, "unit": "GRAM"},
                                            "nutrients": {"kcal": 120, "protein": 24, "carbohydrate": 3, "fat": 1.5}},
                                   "quantity": {"amount": 30, "unit": "GRAM"}}]}]}
            """;

    private static final String VALID_PLAN = """
            {"name": "Bulking",
             "targets": {"kcal": 3000, "protein": 180, "carbohydrate": 400, "fat": 90},
             "meals": [{"name": "Almoço", "time": "12:30",
                        "items": [{"foodId": "00000000-0000-0000-0000-000000000001",
                                   "quantity": {"amount": 200, "unit": "GRAM"}}]}]}
            """;


    @Autowired
    private MockMvc mvc;

    @TestConfiguration
    static class FakeUseCases {

        @Bean
        FindFoodsByIdsUseCase findFoods() {
            return (userId, ids) -> {
                Map<UUID, Food> found = new HashMap<>();
                for (UUID id : ids) {
                    if (!id.equals(RICE_ID)) {
                        throw new FoodNotFoundException(id);
                    }
                    found.put(id, RICE);
                }
                return found;
            };
        }

        @Bean
        ListPlansUseCase listPlans() {
            return userId -> {
                CALLERS.add(userId);
                return List.of(PLAN, PLAN.activated());
            };
        }

        @Bean
        GetPlanUseCase getPlan() {
            return (userId, id) -> {
                CALLERS.add(userId);
                if (!id.equals(PLAN_ID)) {
                    throw new PlanNotFoundException(id);
                }
                return PLAN;
            };
        }

        @Bean
        CreatePlanUseCase createPlan(FindFoodsByIdsUseCase findFoods) {
            return (userId, name, targets, meals, period) -> {
                CALLERS.add(userId);
                DietPlan plan = DietPlan.create(name, targets, meals).withPeriod(period);
                findFoods.findByIds(userId, plan.foodIds());
                return plan;
            };
        }

        @Bean
        ReplacePlanUseCase replacePlan() {
            return (userId, id, name, targets, meals, period) -> {
                CALLERS.add(userId);
                if (!id.equals(PLAN_ID)) {
                    throw new PlanNotFoundException(id);
                }
                return PLAN.withContent(name, targets, meals).withPeriod(period);
            };
        }

        @Bean
        ActivatePlanUseCase activatePlan() {
            return (userId, id) -> {
                CALLERS.add(userId);
                if (!id.equals(PLAN_ID)) {
                    throw new PlanNotFoundException(id);
                }
                return PLAN.activated();
            };
        }

        @Bean
        ExportPlanUseCase exportPlan() {
            return (userId, id) -> {
                CALLERS.add(userId);
                if (!id.equals(PLAN_ID)) {
                    throw new PlanNotFoundException(id);
                }
                return FILE;
            };
        }

        @Bean
        ImportPlanUseCase importPlan() {
            return (userId, file) -> {
                CALLERS.add(userId);
                IMPORTED.add(file);
                return DietPlan.create(file.name(), file.targets(), PLAN.getMeals());
            };
        }

        @Bean
        DeletePlanUseCase deletePlan() {
            return (userId, id) -> {
                CALLERS.add(userId);
                if (!id.equals(PLAN_ID)) {
                    throw new PlanNotFoundException(id);
                }
            };
        }
    }

    @Test
    void everyRouteAsksTheUseCaseOnBehalfOfTheSignedInUser() throws Exception {
        mvc.perform(get("/api/plans"));
        mvc.perform(get("/api/plans/" + PLAN_ID));
        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(VALID_PLAN));
        mvc.perform(put("/api/plans/" + PLAN_ID).contentType(MediaType.APPLICATION_JSON).content(VALID_PLAN));
        mvc.perform(post("/api/plans/" + PLAN_ID + "/activation"));
        mvc.perform(delete("/api/plans/" + PLAN_ID));
        mvc.perform(get("/api/plans/" + PLAN_ID + "/export"));
        mvc.perform(post("/api/plans/import").contentType(MediaType.APPLICATION_JSON).content(VALID_FILE));

        assertThat(CALLERS).hasSize(8).containsOnly(SIGNED_IN);
    }


    @Test
    void listReturnsASummaryOfEachPlan() throws Exception {
        mvc.perform(get("/api/plans"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        [{"id": "00000000-0000-0000-0000-0000000000b1", "name": "Cutting", "active": false},
                         {"id": "00000000-0000-0000-0000-0000000000b1", "name": "Cutting", "active": true}]
                        """))
                .andExpect(jsonPath("$[0].meals").doesNotExist());
    }

    @Test
    void getReturnsThePlanWithTheFoodNames() throws Exception {
        mvc.perform(get("/api/plans/" + PLAN_ID))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"id": "00000000-0000-0000-0000-0000000000b1", "name": "Cutting", "active": false,
                         "targets": {"kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60},
                         "meals": [
                           {"name": "Almoço", "time": "12:30:00",
                            "items": [
                              {"foodId": "00000000-0000-0000-0000-000000000001", "foodName": "Arroz, tipo 1, cozido",
                               "quantity": {"amount": 150, "unit": "GRAM"}},
                              {"foodId": "00000000-0000-0000-0000-000000000001", "foodName": "Arroz, tipo 1, cozido",
                               "quantity": {"amount": 50, "unit": "GRAM"}}]},
                           {"name": "Jantar", "items": [{"foodName": "Arroz, tipo 1, cozido"}]}]}
                        """))
                .andExpect(jsonPath("$.meals[1].time").doesNotExist());
    }

    @Test
    void getOfAnUnknownPlanIsNotFound() throws Exception {
        mvc.perform(get("/api/plans/00000000-0000-0000-0000-0000000000ff"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Not found"))
                .andExpect(jsonPath("$.detail").value("Plan not found: 00000000-0000-0000-0000-0000000000ff"));
    }

    @Test
    void createReturnsTheNewInactivePlan() throws Exception {
        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(VALID_PLAN))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.name").value("Bulking"))
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.targets.kcal").value(3000))
                .andExpect(jsonPath("$.meals[0].time").value("12:30:00"))
                .andExpect(jsonPath("$.meals[0].items[0].foodName").value("Arroz, tipo 1, cozido"))
                .andExpect(jsonPath("$.meals[0].items[0].quantity.amount").value(200));
    }

    @Test
    void createKeepsTheMeasureOfAnItemAndLeavesItOutWhenNotSent() throws Exception {
        String inSpoons = VALID_PLAN.replace("\"quantity\": {\"amount\": 200, \"unit\": \"GRAM\"}",
                "\"quantity\": {\"amount\": 200, \"unit\": \"GRAM\"}, "
                        + "\"measure\": {\"name\": \"colher de sopa\", \"pluralName\": \"colheres de sopa\", \"amount\": 25}");

        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(inSpoons))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.meals[0].items[0].measure.name").value("colher de sopa"))
                .andExpect(jsonPath("$.meals[0].items[0].measure.pluralName").value("colheres de sopa"))
                .andExpect(jsonPath("$.meals[0].items[0].measure.amount").value(25));
        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(VALID_PLAN))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.meals[0].items[0].measure").doesNotExist());
    }

    @Test
    void createWithAMeasureWorthZeroIsABadRequest() throws Exception {
        String worthZero = VALID_PLAN.replace("\"quantity\": {\"amount\": 200, \"unit\": \"GRAM\"}",
                "\"quantity\": {\"amount\": 200, \"unit\": \"GRAM\"}, "
                        + "\"measure\": {\"name\": \"fatia\", \"pluralName\": \"fatias\", \"amount\": 0}");

        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(worthZero))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("A household measure must be worth more than zero"));
    }

    @Test
    void createKeepsThePeriodOfThePlanAndLeavesItEmptyWhenNotSent() throws Exception {
        String week = VALID_PLAN.replace("{\"name\": \"Bulking\",", "{\"name\": \"Bulking\", \"startsOn\": \"2026-12-07\", \"endsOn\": \"2026-12-13\",");

        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(week))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.startsOn").value("2026-12-07"))
                .andExpect(jsonPath("$.endsOn").value("2026-12-13"));
        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(VALID_PLAN))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.startsOn").doesNotExist())
                .andExpect(jsonPath("$.endsOn").doesNotExist());
    }

    @Test
    void createWithAnUnknownFoodIsNotFound() throws Exception {
        String unknownFood = VALID_PLAN.replace("00000000-0000-0000-0000-000000000001", "00000000-0000-0000-0000-000000000002");

        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(unknownFood))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Food not found: 00000000-0000-0000-0000-000000000002"));
    }

    static Stream<Arguments> invalidPlans() {
        String targets = "\"targets\": {\"kcal\": 2000, \"protein\": 140, \"carbohydrate\": 200, \"fat\": 60}";
        String item = "{\"foodId\": \"00000000-0000-0000-0000-000000000001\", \"quantity\": {\"amount\": 100, \"unit\": \"GRAM\"}}";
        String meals = "\"meals\": [{\"name\": \"Almoço\", \"items\": [" + item + "]}]";
        return Stream.of(
                Arguments.of("{\"name\": \" \", " + targets + ", " + meals + "}", "Plan name must have between 1 and 100 characters"),
                Arguments.of("{\"name\": \"Cutting\", " + meals + "}", "targets are required"),
                Arguments.of("{\"name\": \"Cutting\", " + targets + "}", "meals are required"),
                Arguments.of("{\"name\": \"Cutting\", " + targets + ", \"meals\": [null]}", "every meal needs its data"),
                Arguments.of("{\"name\": \"Cutting\", " + targets + ", \"meals\": [{\"name\": \"Almoço\"}]}", "A meal needs at least one item"),
                Arguments.of("{\"name\": \"Cutting\", " + targets + ", \"meals\": [{\"name\": \"Almoço\", \"items\": [null]}]}", "every item needs its data"),
                Arguments.of("{\"name\": \"Cutting\", " + targets + ", \"meals\": [{\"name\": \"Almoço\", \"items\": [{\"quantity\": {\"amount\": 100, \"unit\": \"GRAM\"}}]}]}", "A planned item needs a food and a quantity"),
                Arguments.of("{\"name\": \"Cutting\", " + targets + ", \"meals\": [{\"name\": \"Almoço\", \"items\": [{\"foodId\": \"00000000-0000-0000-0000-000000000001\"}]}]}", "A planned item needs a food and a quantity"),
                Arguments.of("{\"name\": \"Cutting\", \"targets\": {\"kcal\": -1, \"protein\": 1, \"carbohydrate\": 1, \"fat\": 1}, " + meals + "}", "The kcal target must be zero or positive"),
                Arguments.of("{\"name\": \"Cutting\", \"endsOn\": \"2026-12-13\", " + targets + ", " + meals + "}", "A plan period needs a start date"),
                Arguments.of("{\"name\": \"Cutting\", \"startsOn\": \"2026-12-13\", \"endsOn\": \"2026-12-07\", " + targets + ", " + meals + "}", "A plan period cannot end before it starts"));
    }

    @ParameterizedTest
    @MethodSource("invalidPlans")
    void createWithAnInvalidPlanIsABadRequest(String body, String detail) throws Exception {
        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Invalid input"))
                .andExpect(jsonPath("$.detail").value(detail));
    }

    @Test
    void createWithAUnitThatDoesNotExistIsABadRequest() throws Exception {
        mvc.perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_PLAN.replace("GRAM", "TEASPOON")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void replaceReturnsThePlanWithTheNewContent() throws Exception {
        mvc.perform(put("/api/plans/" + PLAN_ID).contentType(MediaType.APPLICATION_JSON).content(VALID_PLAN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(PLAN_ID.toString()))
                .andExpect(jsonPath("$.name").value("Bulking"))
                .andExpect(jsonPath("$.meals.length()").value(1));
    }

    @Test
    void replaceOfAnUnknownPlanIsNotFound() throws Exception {
        mvc.perform(put("/api/plans/00000000-0000-0000-0000-0000000000ff").contentType(MediaType.APPLICATION_JSON).content(VALID_PLAN))
                .andExpect(status().isNotFound());
    }

    @Test
    void replaceWithoutTargetsIsABadRequest() throws Exception {
        mvc.perform(put("/api/plans/" + PLAN_ID).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Bulking\", \"meals\": []}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("targets are required"));
    }

    @Test
    void activationReturnsTheActivePlan() throws Exception {
        mvc.perform(post("/api/plans/" + PLAN_ID + "/activation"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(PLAN_ID.toString()))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void deleteAnswersNoContent() throws Exception {
        mvc.perform(delete("/api/plans/" + PLAN_ID))
                .andExpect(status().isNoContent());
    }

    @Test
    void deleteOfAnUnknownPlanIsANotFoundProblem() throws Exception {
        mvc.perform(delete("/api/plans/00000000-0000-0000-0000-0000000000ff"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Plan not found: 00000000-0000-0000-0000-0000000000ff"));
    }

    @Test
    void activationOfAnUnknownPlanIsNotFound() throws Exception {
        mvc.perform(post("/api/plans/00000000-0000-0000-0000-0000000000ff/activation"))
                .andExpect(status().isNotFound());
    }

    @Test
    void exportWritesTheFileWithEachFoodAsItsSourceKnowsIt() throws Exception {
        mvc.perform(get("/api/plans/" + PLAN_ID + "/export"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"version": 1, "name": "Cutting",
                         "targets": {"kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60},
                         "meals": [{"name": "Almoço", "time": "12:30:00",
                                    "items": [{"food": {"taco": 3, "name": "Arroz, tipo 1, cozido"},
                                               "quantity": {"amount": 320, "unit": "GRAM"},
                                               "alternatives": [{"food": {"barcode": "7891000100103", "name": "Biscoito"},
                                                                 "quantity": {"amount": 40, "unit": "GRAM"}},
                                                                {"food": {"catalog": "bk-whopper", "name": "Whopper (Burger King)"},
                                                                 "quantity": {"amount": 1, "unit": "PORTION"}}]},
                                              {"food": {"name": "Whey", "referenceAmount": {"amount": 30, "unit": "GRAM"},
                                                        "nutrients": {"kcal": 120, "protein": 24, "carbohydrate": 3, "fat": 1.5,
                                                                      "sodium": 50}},
                                               "quantity": {"amount": 30, "unit": "GRAM"},
                                               "alternatives": []}]}]}
                        """, true));
    }

    @Test
    void exportOfAnUnknownPlanIsNotFound() throws Exception {
        mvc.perform(get("/api/plans/00000000-0000-0000-0000-0000000000ff/export"))
                .andExpect(status().isNotFound());
    }

    @Test
    void importReadsTheFileAndReturnsTheNewPlan() throws Exception {
        IMPORTED.clear();

        mvc.perform(post("/api/plans/import").contentType(MediaType.APPLICATION_JSON).content(VALID_FILE))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Importado"))
                .andExpect(jsonPath("$.active").value(false));

        PlanFile file = IMPORTED.getFirst();
        assertThat(file.meals().getFirst().time()).isEqualTo(LocalTime.of(12, 30));
        PlanFileItem rice = file.meals().getFirst().items().getFirst();
        assertThat(rice.food()).isEqualTo(new PlanFileFood.Taco(3, "Arroz"));
        assertThat(rice.measure()).isEqualTo(new Measure("escumadeira", "escumadeiras", new BigDecimal("85")));
        assertThat(rice.alternatives().getFirst().measure().name()).isEqualTo("pacote");
        assertThat(rice.alternatives().get(1).measure()).isNull();
        assertThat(rice.alternatives().getFirst().food()).isEqualTo(new PlanFileFood.Product("7891000100103", null));
        assertThat(rice.alternatives().get(1).food()).isEqualTo(new PlanFileFood.Catalog("bk-whopper", null));
        PlanFileItem whey = file.meals().getFirst().items().get(1);
        PlanFileFood.Custom wheyFood = (PlanFileFood.Custom) whey.food();
        assertThat(wheyFood.nutrients().fat()).isEqualByComparingTo("1.5");
        assertThat(wheyFood.nutrients().fiber()).isNull();
        assertThat(whey.alternatives()).isEmpty();
    }

    static Stream<Arguments> invalidFiles() {
        String targets = "\"targets\": {\"kcal\": 2000, \"protein\": 140, \"carbohydrate\": 200, \"fat\": 60}";
        String quantity = "\"quantity\": {\"amount\": 100, \"unit\": \"GRAM\"}";
        String meal = "{\"name\": \"Almoço\", \"items\": [%s]}";
        return Stream.of(
                Arguments.of("{\"name\": \"Cutting\", " + targets + ", \"meals\": []}", "Only version 1 of the plan file is supported"),
                Arguments.of("{\"version\": 2, \"name\": \"Cutting\", " + targets + ", \"meals\": []}", "Only version 1 of the plan file is supported"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", \"meals\": []}", "targets are required"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + "}", "meals are required"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [null]}", "every meal needs its data"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [{\"name\": \"Almoço\"}]}", "A meal needs at least one item"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [" + meal.formatted("null") + "]}", "every item needs its data"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [" + meal.formatted("{" + quantity + "}") + "]}", "Every item of the plan file needs a food"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [" + meal.formatted("{\"food\": {\"taco\": 3, \"barcode\": \"7891000100103\"}, " + quantity + "}") + "]}", "A food of the plan file needs exactly one of taco, barcode, catalog or nutrients"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [" + meal.formatted("{\"food\": {\"catalog\": \"bk-whopper\", \"barcode\": \"7891000100103\"}, " + quantity + "}") + "]}", "A food of the plan file needs exactly one of taco, barcode, catalog or nutrients"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [" + meal.formatted("{\"food\": {\"name\": \"Arroz\"}, " + quantity + "}") + "]}", "A food of the plan file needs exactly one of taco, barcode, catalog or nutrients"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [" + meal.formatted("{\"food\": {\"name\": \"Whey\", \"nutrients\": {\"kcal\": 1, \"protein\": 1, \"carbohydrate\": 1, \"fat\": 1}}, " + quantity + "}") + "]}", "A custom food of the plan file needs a name, a reference amount and nutrients"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [" + meal.formatted("{\"food\": {\"taco\": 3}, " + quantity + ", \"alternatives\": [null]}") + "]}", "every alternative needs its data"),
                Arguments.of("{\"version\": 1, \"name\": \"Cutting\", " + targets + ", \"meals\": [" + meal.formatted("{\"food\": {\"taco\": 3}, " + quantity + ", \"alternatives\": [{" + quantity + "}]}") + "]}", "Every alternative of the plan file needs a food"));
    }

    @ParameterizedTest
    @MethodSource("invalidFiles")
    void importOfAnInvalidFileIsABadRequest(String body, String detail) throws Exception {
        mvc.perform(post("/api/plans/import").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Invalid input"))
                .andExpect(jsonPath("$.detail").value(detail));
    }
}
