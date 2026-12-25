package app.lyra.plan;

import app.lyra.TestSessions;
import app.lyra.TestUsers;
import app.lyra.TestcontainersConfiguration;
import app.lyra.food.application.port.out.ProductCatalog;
import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Product;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.UserId;
import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import({TestcontainersConfiguration.class, PlanImportApiTest.FakeSource.class})
class PlanImportApiTest {

    private static final String BISCUIT = "7891000100103";
    private static final String CRACKER = "7891000100110";
    private static final String UNKNOWN = "00000000";

    private static Consumer<Barcode> duringLookup;

    @TestConfiguration
    static class FakeSource {

        @Bean
        @Primary
        ProductCatalog productCatalog() {
            return barcode -> {
                duringLookup.accept(barcode);
                return barcode.value().equals(UNKNOWN) ? Optional.empty() : Optional.of(new Product(product(), List.of(), null));
            };
        }

        private static Food product() {
            return new Food(UUID.randomUUID(), "Produto de teste", FoodSource.OPEN_FOOD_FACTS,
                    new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM),
                    new Nutrients(BigDecimal.TEN, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));
        }
    }

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient jdbc;

    @Autowired
    private HikariDataSource dataSource;

    private UserId ana;
    private UserId bruno;

    @BeforeEach
    void twoUsers() {
        ana = TestUsers.insert(jdbc);
        bruno = TestUsers.insert(jdbc);
        duringLookup = barcode -> {
        };
    }

    @AfterEach
    void removeWhatTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    void looksUpTheProductsWithoutHoldingADatabaseConnection() throws Exception {
        int[] mostConnections = {0};
        duringLookup = barcode ->
                mostConnections[0] = Math.max(mostConnections[0], dataSource.getHikariPoolMXBean().getActiveConnections());

        importPlan(ana, product(BISCUIT), product(CRACKER)).andExpect(status().isCreated());

        assertThat(mostConnections[0]).isZero();
    }

    @Test
    void anImportThatFailsKeepsTheProductsAlreadyFoundAndNothingElse() throws Exception {
        importPlan(ana, product(BISCUIT), custom("Whey"), product(UNKNOWN))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Product not found: " + UNKNOWN));

        assertThat(count("food where source = 'OPEN_FOOD_FACTS'")).isEqualTo(1);
        assertThat(count("food where source = 'CUSTOM'")).isZero();
        assertThat(count("diet_plan")).isZero();
    }

    @Test
    void refusesASecondImportOfTheSameUserWhileTheFirstRuns() throws Exception {
        int[] statuses = new int[2];
        duringLookup = barcode -> {
            duringLookup = other -> {
            };
            statuses[0] = statusOf(ana);
            statuses[1] = statusOf(bruno);
        };

        importPlan(ana, product(BISCUIT)).andExpect(status().isCreated());

        assertThat(statuses).containsExactly(409, 201);
        importPlan(ana, product(BISCUIT)).andExpect(status().isCreated());
    }

    @Test
    void eachItemKeepsItsOwnCustomFood() throws Exception {
        importPlan(ana, custom("Whey")).andExpect(status().isCreated());

        importPlan(ana, custom("Aveia"), custom("WHEY"), custom("Creme"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.meals[0].items[*].foodName").value(contains("Aveia", "Whey", "Creme")));

        assertThat(count("food where source = 'CUSTOM'")).isEqualTo(3);
    }

    @Test
    void importingTheSameFileAgainRepeatsNoMeasure() throws Exception {
        String[] items = IntStream.range(0, 100)
                .mapToObj(index -> item("{\"taco\": 3}", ", \"measure\": {\"name\": \"medida " + index
                        + "\", \"pluralName\": \"medidas\", \"amount\": 50}"))
                .toArray(String[]::new);

        importPlan(ana, items).andExpect(status().isCreated());
        importPlan(ana, items).andExpect(status().isCreated());

        assertThat(count("household_measure where user_id is not null")).isEqualTo(100);
    }

    private int statusOf(UserId user) {
        try {
            return importPlan(user, custom("Whey")).andReturn().getResponse().getStatus();
        } catch (Exception failure) {
            throw new IllegalStateException(failure);
        }
    }

    private ResultActions importPlan(UserId user, String... items) throws Exception {
        String file = """
                {"version": 1, "name": "Importado",
                 "targets": {"kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60},
                 "meals": [{"name": "Almoço", "items": [%s]}]}
                """.formatted(String.join(",", items));
        return mvc.perform(post("/api/plans/import").contentType(MediaType.APPLICATION_JSON).content(file).with(TestSessions.of(user)));
    }

    private static String product(String barcode) {
        return item("{\"barcode\": \"" + barcode + "\"}", "");
    }

    private static String custom(String name) {
        return item("""
                {"name": "%s", "referenceAmount": {"amount": 30, "unit": "GRAM"},
                 "nutrients": {"kcal": 120, "protein": 24, "carbohydrate": 3, "fat": 1.5}}
                """.formatted(name), "");
    }

    private static String item(String food, String measure) {
        return "{\"food\": " + food + ", \"quantity\": {\"amount\": 100, \"unit\": \"GRAM\"}" + measure + "}";
    }

    private int count(String tableAndFilter) {
        return jdbc.sql("select count(*) from " + tableAndFilter).query(Integer.class).single();
    }
}
