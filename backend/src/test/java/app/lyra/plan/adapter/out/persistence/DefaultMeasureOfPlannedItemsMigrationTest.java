package app.lyra.plan.adapter.out.persistence;

import app.lyra.TestUsers;
import app.lyra.TestcontainersConfiguration;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class DefaultMeasureOfPlannedItemsMigrationTest {

    private static final String CHEESE = "taco:463";

    @Autowired
    private JdbcClient jdbc;

    private UUID cheeseItem;
    private UUID cheeseAlternative;
    private UUID riceItem;
    private UUID ownMeasureItem;
    private UUID tinyItem;

    @BeforeEach
    void planWithItemsInGrams() {
        UserId owner = TestUsers.insert(jdbc);
        UUID plan = UUID.randomUUID();
        UUID meal = UUID.randomUUID();
        jdbc.sql("""
                insert into diet_plan (id, name, active, target_kcal, target_protein, target_carbohydrate, target_fat, user_id)
                values (:id, 'Plan', true, 1, 1, 1, 1, :user)
                """).param("id", plan).param("user", owner.value()).update();
        jdbc.sql("insert into planned_meal (id, plan_id, meal_order, name) values (:id, :plan, 0, 'Breakfast')")
                .param("id", meal).param("plan", plan).update();
        UUID cheese = foodId(CHEESE);
        UUID rice = customFood(owner, "Rice");
        cheeseItem = item(meal, 0, cheese);
        riceItem = item(meal, 1, rice);
        ownMeasureItem = item(meal, 2, cheese);
        jdbc.sql("""
                update planned_item set measure_name = 'porção', measure_plural_name = 'porções', measure_amount = 50 where id = :id
                """).param("id", ownMeasureItem).update();
        tinyItem = item(meal, 3, cheese);
        jdbc.sql("update planned_item set quantity_amount = 5 where id = :id").param("id", tinyItem).update();
        cheeseAlternative = UUID.randomUUID();
        jdbc.sql("""
                insert into planned_item_alternative (id, item_id, alternative_order, food_id, quantity_amount, quantity_unit)
                values (:id, :item, 0, :food, 30, 'GRAM')
                """).param("id", cheeseAlternative).param("item", riceItem).param("food", cheese).update();
    }

    @AfterEach
    void cleanUp() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    void anItemWithoutMeasureGetsTheSeededMeasureOfItsFood() throws IOException {
        migrate();

        assertThat(measureOf("planned_item", cheeseItem)).containsExactly("fatia", "fatias", "20");
        assertThat(measureOf("planned_item_alternative", cheeseAlternative)).containsExactly("fatia", "fatias", "20");
    }

    @Test
    void theQuantityDoesNotChange() throws IOException {
        migrate();

        Integer grams = jdbc.sql("select quantity_amount::int from planned_item where id = :id").param("id", cheeseItem)
                .query(Integer.class).single();
        assertThat(grams).isEqualTo(30);
    }

    @Test
    void aFoodWithoutANaturalMeasureStaysInGrams() throws IOException {
        migrate();

        assertThat(measureOf("planned_item", riceItem)).containsExactly(null, null, null);
    }

    @Test
    void aQuantityBelowHalfAMeasureStaysInGrams() throws IOException {
        migrate();

        assertThat(measureOf("planned_item", tinyItem)).containsExactly(null, null, null);
    }

    @Test
    void aMeasureAlreadyChosenIsKept() throws IOException {
        migrate();

        assertThat(measureOf("planned_item", ownMeasureItem)).containsExactly("porção", "porções", "50");
    }

    private void migrate() throws IOException {
        String script = new ClassPathResource("db/migration/V18__apply_default_measure_to_planned_items.sql")
                .getContentAsString(StandardCharsets.UTF_8);
        for (String statement : script.split(";")) {
            if (!statement.isBlank()) {
                jdbc.sql(statement).update();
            }
        }
    }

    private List<String> measureOf(String table, UUID id) {
        return jdbc.sql("select measure_name, measure_plural_name, measure_amount::int::text from " + table + " where id = :id")
                .param("id", id)
                .query((rs, row) -> java.util.Arrays.asList(rs.getString(1), rs.getString(2), rs.getString(3)))
                .single();
    }

    private UUID foodId(String reference) {
        return jdbc.sql("select id from food where source_reference = :reference").param("reference", reference)
                .query(UUID.class).single();
    }

    private UUID customFood(UserId owner, String name) {
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                insert into food (id, user_id, name, search_name, source, reference_amount, reference_unit, kcal, protein, carbohydrate, fat)
                values (:id, :user, :name, lower(:name), 'CUSTOM', 100, 'GRAM', 1, 1, 1, 1)
                """).param("id", id).param("user", owner.value()).param("name", name).update();
        return id;
    }

    private UUID item(UUID meal, int order, UUID food) {
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                insert into planned_item (id, meal_id, item_order, food_id, quantity_amount, quantity_unit)
                values (:id, :meal, :order, :food, 30, 'GRAM')
                """).param("id", id).param("meal", meal).param("order", order).param("food", food).update();
        return id;
    }
}
