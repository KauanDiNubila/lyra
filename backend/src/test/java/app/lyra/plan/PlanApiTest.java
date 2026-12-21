package app.lyra.plan;

import app.lyra.Concurrently;
import app.lyra.TestSessions;
import app.lyra.TestcontainersConfiguration;
import app.lyra.TestUsers;
import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.shared.domain.UserId;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.DefaultTransactionDefinition;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class PlanApiTest {

    private UserId user;

    @Autowired
    private MockMvc mvc;

    private ResultActions perform(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.with(TestSessions.of(user)));
    }

    @Autowired
    private JdbcClient jdbc;

    @Autowired
    private PlanRepository planRepository;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @BeforeEach
    void signInAUser() {
        user = TestUsers.insert(jdbc);
    }

    @AfterEach
    void removeThePlansTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    void aWholePlanFromCreatingToReplacing() throws Exception {
        List<String> foods = tacoFoodIds();
        String id = createPlan(plan("Cutting",
                meal("Almoço", "12:30", item(foods.get(0), "150"), item(foods.get(1), "100")),
                meal("Jantar", null, item(foods.get(0), "100"))));

        perform(get("/api/plans/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Cutting"))
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.targets.kcal").value(2000))
                .andExpect(jsonPath("$.meals.length()").value(2))
                .andExpect(jsonPath("$.meals[0].name").value("Almoço"))
                .andExpect(jsonPath("$.meals[0].time").value("12:30:00"))
                .andExpect(jsonPath("$.meals[0].items.length()").value(2))
                .andExpect(jsonPath("$.meals[0].items[0].foodName").isNotEmpty())
                .andExpect(jsonPath("$.meals[0].items[0].referenceAmount.amount").isNumber())
                .andExpect(jsonPath("$.meals[0].items[0].nutrients.kcal").isNumber())
                .andExpect(jsonPath("$.meals[0].items[0].quantity.amount").value(150))
                .andExpect(jsonPath("$.meals[1].name").value("Jantar"));

        perform(get("/api/plans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].name").value("Cutting"))
                .andExpect(jsonPath("$[0].active").value(false));

        perform(put("/api/plans/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(plan("Bulking", meal("Café da manhã", null, item(foods.get(2), "50")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.name").value("Bulking"));

        perform(get("/api/plans/" + id))
                .andExpect(jsonPath("$.meals.length()").value(1))
                .andExpect(jsonPath("$.meals[0].name").value("Café da manhã"))
                .andExpect(jsonPath("$.meals[0].items[0].quantity.amount").value(50));
    }

    @Test
    void activatingAPlanDeactivatesTheOneThatWasActive() throws Exception {
        List<String> foods = tacoFoodIds();
        String first = createPlan(plan("Primeiro", meal("Almoço", null, item(foods.get(0), "100"))));
        String second = createPlan(plan("Segundo", meal("Almoço", null, item(foods.get(0), "100"))));

        perform(post("/api/plans/" + first + "/activation"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true));
        assertThat(activePlanIds()).containsExactly(first);

        perform(post("/api/plans/" + second + "/activation"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(second))
                .andExpect(jsonPath("$.active").value(true));

        assertThat(activePlanIds()).containsExactly(second);
        perform(get("/api/plans/" + first)).andExpect(jsonPath("$.active").value(false));
    }

    @Test
    void activatingThePlanThatIsAlreadyActiveChangesNothing() throws Exception {
        String id = createPlan(plan("Cutting", meal("Almoço", null, item(tacoFoodIds().get(0), "100"))));

        perform(post("/api/plans/" + id + "/activation")).andExpect(status().isOk());
        perform(post("/api/plans/" + id + "/activation"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true));

        assertThat(activePlanIds()).containsExactly(id);
    }

    @Test
    void activatingTwoPlansAtTheSameTimeLeavesExactlyOneActive() throws Exception {
        String food = tacoFoodIds().get(0);
        String first = createPlan(plan("Primeiro", meal("Almoço", null, item(food, "100"))));
        String second = createPlan(plan("Segundo", meal("Almoço", null, item(food, "100"))));

        for (int round = 0; round < 10; round++) {
            List<Integer> statuses = Concurrently.run(List.of(() -> activate(first), () -> activate(second)));

            assertThat(statuses).containsOnly(200);
            assertThat(activePlanIds()).hasSize(1);
        }
    }

    @Test
    void replacingTheActivePlanWhileAnotherIsActivatedLeavesExactlyOneActive() throws Exception {
        String food = tacoFoodIds().get(0);
        String first = createPlan(plan("Primeiro", meal("Almoço", null, item(food, "100"))));
        String second = createPlan(plan("Segundo", meal("Almoço", null, item(food, "100"))));

        for (int round = 0; round < 10; round++) {
            assertThat(activate(first)).isEqualTo(200);

            List<Integer> statuses = Concurrently.run(List.of(
                    () -> activate(second),
                    () -> replace(first, plan("Primeiro", meal("Almoço", null, item(food, "50"))))));

            assertThat(statuses).containsOnly(200);
            assertThat(activePlanIds()).hasSize(1);
        }
    }

    @Test
    void replacingAPlanLeavesNoMealOrItemBehind() throws Exception {
        List<String> foods = tacoFoodIds();
        String id = createPlan(plan("Cutting",
                meal("Café da manhã", null, item(foods.get(0), "50")),
                meal("Almoço", null, item(foods.get(0), "150"), item(foods.get(1), "100")),
                meal("Jantar", null, item(foods.get(1), "100"))));
        assertThat(count("planned_meal")).isEqualTo(3);
        assertThat(count("planned_item")).isEqualTo(4);

        perform(put("/api/plans/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(plan("Cutting", meal("Almoço", null, item(foods.get(0), "150")))))
                .andExpect(status().isOk());

        assertThat(count("planned_meal")).isEqualTo(1);
        assertThat(count("planned_item")).isEqualTo(1);
    }

    @Test
    void anItemKeepsItsSubstitutionsAndReplacingThePlanLeavesNoneBehind() throws Exception {
        List<String> foods = tacoFoodIds();
        String rice = "{\"foodId\": \"%s\", \"quantity\": {\"amount\": 320, \"unit\": \"GRAM\"}, \"alternatives\": [%s]}"
                .formatted(foods.get(0), item(foods.get(1), "400"));
        String id = createPlan(plan("Cutting", meal("Almoço", null, rice)));

        perform(get("/api/plans/" + id))
                .andExpect(jsonPath("$.meals[0].items[0].alternatives.length()").value(1))
                .andExpect(jsonPath("$.meals[0].items[0].alternatives[0].foodId").value(foods.get(1)))
                .andExpect(jsonPath("$.meals[0].items[0].alternatives[0].foodName").isString())
                .andExpect(jsonPath("$.meals[0].items[0].alternatives[0].quantity.amount").value(400));
        assertThat(count("planned_item_alternative")).isEqualTo(1);

        assertThat(replace(id, plan("Cutting", meal("Almoço", null, item(foods.get(0), "320"))))).isEqualTo(200);
        assertThat(count("planned_item_alternative")).isZero();

        String inPortions = "{\"foodId\": \"%s\", \"quantity\": {\"amount\": 320, \"unit\": \"GRAM\"}, \"alternatives\": [%s]}"
                .formatted(foods.get(0), "{\"foodId\": \"%s\", \"quantity\": {\"amount\": 1, \"unit\": \"PORTION\"}}".formatted(foods.get(1)));
        assertThat(replace(id, plan("Cutting", meal("Almoço", null, inPortions)))).isEqualTo(400);
    }

    @Test
    void deletingAPlanRemovesItsMealsAndItemsAndKeepsTheOtherPlans() throws Exception {
        List<String> foods = tacoFoodIds();
        String doomed = createPlan(plan("Cutting",
                meal("Almoço", null, item(foods.get(0), "150"), item(foods.get(1), "100")),
                meal("Jantar", null, item(foods.get(1), "100"))));
        String kept = createPlan(plan("Bulking", meal("Almoço", null, item(foods.get(0), "200"))));

        perform(delete("/api/plans/" + doomed)).andExpect(status().isNoContent());

        perform(get("/api/plans/" + doomed)).andExpect(status().isNotFound());
        perform(get("/api/plans")).andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].id").value(kept));
        assertThat(count("planned_meal")).isEqualTo(1);
        assertThat(count("planned_item")).isEqualTo(1);
        perform(delete("/api/plans/" + doomed)).andExpect(status().isNotFound());
    }

    @Test
    void deletingTheActivePlanLeavesNoPlanActiveAndAnotherCanBeActivated() throws Exception {
        String food = tacoFoodIds().get(0);
        String active = createPlan(plan("Cutting", meal("Almoço", null, item(food, "100"))));
        String other = createPlan(plan("Bulking", meal("Almoço", null, item(food, "100"))));
        perform(post("/api/plans/" + active + "/activation")).andExpect(status().isOk());

        perform(delete("/api/plans/" + active)).andExpect(status().isNoContent());

        assertThat(activePlanIds()).isEmpty();
        perform(post("/api/plans/" + other + "/activation")).andExpect(status().isOk());
        assertThat(activePlanIds()).containsExactly(other);
    }

    @Test
    void deletingAPlanWaitsForWhoHoldsThePlanLock() throws Exception {
        String id = createPlan(plan("Cutting", meal("Almoço", null, item(tacoFoodIds().get(0), "100"))));
        ExecutorService executor = Executors.newSingleThreadExecutor();
        TransactionStatus lock = transactionManager.getTransaction(new DefaultTransactionDefinition());
        Future<Integer> deletion;
        try {
            planRepository.lockPlanChanges(user);
            deletion = executor.submit(() -> deletePlan(id));

            assertThatThrownBy(() -> deletion.get(500, TimeUnit.MILLISECONDS)).isInstanceOf(TimeoutException.class);
            assertThat(planIds()).containsExactly(id);
        } finally {
            transactionManager.commit(lock);
            executor.shutdown();
        }

        assertThat(deletion.get(5, TimeUnit.SECONDS)).isEqualTo(204);
        assertThat(planIds()).isEmpty();
    }

    @Test
    void deletingTheActivePlanKeepsTheDaysAlreadyFilledAndRemovesTheirTargets() throws Exception {
        String id = createPlan(plan("Cutting", meal("Almoço", null, item(tacoFoodIds().get(0), "150"))));
        perform(post("/api/plans/" + id + "/activation")).andExpect(status().isOk());
        perform(post("/api/diary/2026-11-19/plan")).andExpect(status().isOk());
        perform(get("/api/diary/2026-11-19"))
                .andExpect(jsonPath("$.targets.kcal").value(2000))
                .andExpect(jsonPath("$.meals[0].entries.length()").value(1));
        String before = perform(get("/api/diary/2026-11-19")).andReturn().getResponse().getContentAsString();

        perform(delete("/api/plans/" + id)).andExpect(status().isNoContent());

        String after = perform(get("/api/diary/2026-11-19"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.targets").doesNotExist())
                .andExpect(jsonPath("$.meals[0].entries[0].planned").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        assertThat(JsonPath.<Object>read(after, "$.meals")).isEqualTo(JsonPath.<Object>read(before, "$.meals"));
        assertThat(JsonPath.<Object>read(after, "$.total")).isEqualTo(JsonPath.<Object>read(before, "$.total"));
        perform(post("/api/diary/2026-11-20/plan")).andExpect(status().isNotFound());
    }

    @Test
    void deletingTheActivePlanWhileAnotherIsActivatedNeverBringsItBack() throws Exception {
        String food = tacoFoodIds().get(0);

        for (int round = 0; round < 15; round++) {
            String doomed = createPlan(plan("Cutting", meal("Almoço", null, item(food, "100"))));
            String other = createPlan(plan("Bulking", meal("Almoço", null, item(food, "100"))));
            assertThat(activate(doomed)).isEqualTo(200);

            List<Integer> statuses = Concurrently.run(List.of(() -> activate(other), () -> deletePlan(doomed)));

            assertThat(statuses).containsExactly(200, 204);
            assertThat(planIds()).containsExactly(other);
            assertThat(activePlanIds()).containsExactly(other);
            assertThat(deletePlan(other)).isEqualTo(204);
        }
    }

    @Test
    void anUnknownFoodOrPlanIsNotFound() throws Exception {
        String unknown = UUID.randomUUID().toString();
        String body = plan("Cutting", meal("Almoço", null, item(unknown, "100")));

        perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Food not found: " + unknown));
        perform(get("/api/plans/" + unknown))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Plan not found: " + unknown));
        perform(put("/api/plans/" + unknown).contentType(MediaType.APPLICATION_JSON)
                        .content(plan("Cutting", meal("Almoço", null, item(tacoFoodIds().get(0), "100")))))
                .andExpect(status().isNotFound());
        perform(post("/api/plans/" + unknown + "/activation")).andExpect(status().isNotFound());
        perform(delete("/api/plans/" + unknown))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Plan not found: " + unknown));
    }

    @Test
    void anInvalidPlanIsABadRequest() throws Exception {
        String food = tacoFoodIds().get(0);

        perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON)
                        .content(plan(" ", meal("Almoço", null, item(food, "100")))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Plan name must have between 1 and 100 characters"));
        perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON)
                        .content(plan("Cutting", meal("Almoço", null, item(food, "0")))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("The planned quantity must be positive"));
        perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON)
                        .content(plan("Cutting", meal("Almoço", null, item(food, "100")), meal("Almoço", null, item(food, "50")))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Meal names must be different inside a plan"));
    }

    @Test
    void aUnitThatIsNotTheUnitOfTheFoodIsRejectedAndDoesNotChangeTheSavedPlan() throws Exception {
        String food = tacoFoodIds().get(0);
        String id = createPlan(plan("Cutting", meal("Almoço", null, item(food, "100"))));
        String inMilliliters = plan("Bulking", meal("Almoço", null,
                "{\"foodId\": \"" + food + "\", \"quantity\": {\"amount\": 100, \"unit\": \"MILLILITER\"}}"));

        perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(inMilliliters))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(containsString("must be in GRAM")));
        perform(put("/api/plans/" + id).contentType(MediaType.APPLICATION_JSON).content(inMilliliters))
                .andExpect(status().isBadRequest());

        perform(get("/api/plans/" + id)).andExpect(jsonPath("$.name").value("Cutting"));
        perform(get("/api/plans")).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void aPlanFileImportsAsAnInactivePlanAndItsExportImportsAgainWithoutRepeatingCustomFoods() throws Exception {
        String id = importPlan(planFile(
                "{\"food\": {\"taco\": 3}, \"quantity\": {\"amount\": 320, \"unit\": \"GRAM\"},"
                        + " \"alternatives\": [{\"food\": {\"taco\": 91}, \"quantity\": {\"amount\": 400, \"unit\": \"GRAM\"}}]}",
                "{\"food\": " + WHEY + ", \"quantity\": {\"amount\": 30, \"unit\": \"GRAM\"}}"));

        perform(get("/api/plans/" + id))
                .andExpect(jsonPath("$.name").value("Importado"))
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.meals[0].time").value("12:30:00"))
                .andExpect(jsonPath("$.meals[0].items[0].foodName").value("Arroz branco cozido (tipo 1)"))
                .andExpect(jsonPath("$.meals[0].items[0].alternatives[0].foodName").value("Batata inglesa cozida"))
                .andExpect(jsonPath("$.meals[0].items[1].foodName").value("Whey"));
        assertThat(customFoodsOfTheUser()).isEqualTo(1);

        String exported = perform(get("/api/plans/" + id + "/export"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.meals[0].items[0].food.taco").value(3))
                .andExpect(jsonPath("$.meals[0].items[0].food.name").value("Arroz branco cozido (tipo 1)"))
                .andExpect(jsonPath("$.meals[0].items[0].alternatives[0].food.taco").value(91))
                .andExpect(jsonPath("$.meals[0].items[1].food.nutrients.fat").value(1.5))
                .andExpect(jsonPath("$.meals[0].items[1].food.referenceAmount.amount").value(30))
                .andReturn().getResponse().getContentAsString();

        String again = importPlan(exported);

        assertThat(again).isNotEqualTo(id);
        assertThat(planIds()).containsExactly(id, again);
        assertThat(customFoodsOfTheUser()).isEqualTo(1);
    }

    @Test
    void anImportThatFailsLeavesNoPlanAndNoCustomFoodBehind() throws Exception {
        String inPortions = planFile(
                "{\"food\": " + WHEY + ", \"quantity\": {\"amount\": 30, \"unit\": \"GRAM\"}}",
                "{\"food\": {\"taco\": 3}, \"quantity\": {\"amount\": 1, \"unit\": \"PORTION\"}}");

        perform(post("/api/plans/import").contentType(MediaType.APPLICATION_JSON).content(inPortions))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Quantity of Arroz branco cozido (tipo 1) must be in GRAM"));

        assertThat(planIds()).isEmpty();
        assertThat(customFoodsOfTheUser()).isZero();
    }

    @Test
    void anImportWithATacoNumberThatDoesNotExistIsABadRequest() throws Exception {
        String unknown = planFile("{\"food\": {\"taco\": 99999}, \"quantity\": {\"amount\": 100, \"unit\": \"GRAM\"}}");

        perform(post("/api/plans/import").contentType(MediaType.APPLICATION_JSON).content(unknown))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("There is no TACO food with the number 99999"));
        perform(get("/api/plans/" + UUID.randomUUID() + "/export")).andExpect(status().isNotFound());
    }

    private static final String WHEY = """
            {"name": "Whey", "referenceAmount": {"amount": 30, "unit": "GRAM"},
             "nutrients": {"kcal": 120, "protein": 24, "carbohydrate": 3, "fat": 1.5}}
            """;

    private static String planFile(String... items) {
        return """
                {"version": 1, "name": "Importado",
                 "targets": {"kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60},
                 "meals": [{"name": "Almoço", "time": "12:30", "items": [%s]}]}
                """.formatted(String.join(",", items));
    }

    private String importPlan(String file) throws Exception {
        String body = perform(post("/api/plans/import").contentType(MediaType.APPLICATION_JSON).content(file))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private int customFoodsOfTheUser() {
        return jdbc.sql("select count(*) from food where user_id = ?").param(user.value()).query(Integer.class).single();
    }

    private List<String> tacoFoodIds() throws Exception {
        String body = perform(get("/api/foods").param("query", "cozido"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$[*].id");
    }

    private String createPlan(String json) throws Exception {
        String body = perform(post("/api/plans").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private int activate(String id) throws Exception {
        return perform(post("/api/plans/" + id + "/activation")).andReturn().getResponse().getStatus();
    }

    private int replace(String id, String json) throws Exception {
        return perform(put("/api/plans/" + id).contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getStatus();
    }

    private int deletePlan(String id) throws Exception {
        return perform(delete("/api/plans/" + id)).andReturn().getResponse().getStatus();
    }

    private List<String> planIds() throws Exception {
        String body = perform(get("/api/plans")).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$[*].id");
    }

    private List<String> activePlanIds() throws Exception {
        String body = perform(get("/api/plans")).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$[?(@.active == true)].id");
    }

    private int count(String table) {
        return jdbc.sql("select count(*) from " + table).query(Integer.class).single();
    }

    private static String plan(String name, String... meals) {
        return """
                {"name": "%s",
                 "targets": {"kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60},
                 "meals": [%s]}
                """.formatted(name, String.join(",", meals));
    }

    private static String meal(String name, String time, String... items) {
        String timeField = time == null ? "" : "\"time\": \"" + time + "\", ";
        return "{\"name\": \"%s\", %s\"items\": [%s]}".formatted(name, timeField, String.join(",", items));
    }

    private static String item(String foodId, String grams) {
        return "{\"foodId\": \"%s\", \"quantity\": {\"amount\": %s, \"unit\": \"GRAM\"}}".formatted(foodId, grams);
    }
}
