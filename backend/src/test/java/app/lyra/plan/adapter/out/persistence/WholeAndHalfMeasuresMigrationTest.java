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
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class WholeAndHalfMeasuresMigrationTest {

    private static final String EGG = "taco:488";

    @Autowired
    private JdbcClient jdbc;

    private UUID meal;

    @BeforeEach
    void planWithOneMeal() {
        UserId owner = TestUsers.insert(jdbc);
        UUID plan = UUID.randomUUID();
        meal = UUID.randomUUID();
        jdbc.sql("""
                insert into diet_plan (id, name, active, target_kcal, target_protein, target_carbohydrate, target_fat, user_id)
                values (:id, 'Plan', true, 1, 1, 1, 1, :user)
                """).param("id", plan).param("user", owner.value()).update();
        jdbc.sql("insert into planned_meal (id, plan_id, meal_order, name) values (:id, :plan, 0, 'Breakfast')")
                .param("id", meal).param("plan", plan).update();
    }

    @AfterEach
    void cleanUp() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    void brokenCountsMoveToTheClosestWholeOrHalf() throws IOException {
        UUID twoAndABit = eggs(0, 100);
        UUID almostOneAndAHalf = eggs(1, 65);
        UUID alternative = eggsInsteadOf(twoAndABit, 100);

        migrate();

        assertThat(gramsOf("planned_item", twoAndABit)).isEqualByComparingTo("90");
        assertThat(gramsOf("planned_item", almostOneAndAHalf)).isEqualByComparingTo("67.5");
        assertThat(gramsOf("planned_item_alternative", alternative)).isEqualByComparingTo("90");
    }

    @Test
    void whatIsAlreadyRightOrInGramsStays() throws IOException {
        UUID threeEggs = eggs(0, 135);
        UUID inGrams = eggs(1, 100);
        jdbc.sql("update planned_item set measure_name = null, measure_plural_name = null, measure_amount = null where id = :id")
                .param("id", inGrams).update();

        migrate();

        assertThat(gramsOf("planned_item", threeEggs)).isEqualByComparingTo("135");
        assertThat(gramsOf("planned_item", inGrams)).isEqualByComparingTo("100");
    }

    @Test
    void potatoesGoBackToTheGramsOfThePlan() throws IOException {
        UUID item = eggs(0, 90);
        UUID alternative = eggsInsteadOf(item, 90);
        turnIntoSweetPotato("planned_item", item);
        turnIntoSweetPotato("planned_item_alternative", alternative);

        migrate();

        assertThat(gramsOf("planned_item", item)).isEqualByComparingTo("535");
        assertThat(gramsOf("planned_item_alternative", alternative)).isEqualByComparingTo("535");
        assertThat(hasMeasure("planned_item", item)).isFalse();
        assertThat(hasMeasure("planned_item_alternative", alternative)).isFalse();
    }

    private void turnIntoSweetPotato(String table, UUID id) {
        jdbc.sql("update " + table + """
                 set quantity_amount = 535, measure_amount = 355,
                 food_id = (select id from food where source_reference = 'taco:88') where id = :id
                """).param("id", id).update();
    }

    private boolean hasMeasure(String table, UUID id) {
        return jdbc.sql("select measure_name is not null from " + table + " where id = :id").param("id", id)
                .query(Boolean.class).single();
    }

    private void migrate() throws IOException {
        String script = new ClassPathResource("db/migration/V20__count_planned_measures_in_wholes_and_halves.sql")
                .getContentAsString(StandardCharsets.UTF_8);
        for (String statement : script.split(";")) {
            if (!statement.isBlank()) {
                jdbc.sql(statement).update();
            }
        }
    }

    private BigDecimal gramsOf(String table, UUID id) {
        return jdbc.sql("select quantity_amount from " + table + " where id = :id").param("id", id).query(BigDecimal.class).single();
    }

    private UUID eggs(int order, int grams) {
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                insert into planned_item (id, meal_id, item_order, food_id, quantity_amount, quantity_unit,
                                          measure_name, measure_plural_name, measure_amount)
                select :id, :meal, :order, id, :grams, 'GRAM', 'unidade', 'unidades', 45 from food where source_reference = :egg
                """).param("id", id).param("meal", meal).param("order", order).param("grams", grams).param("egg", EGG).update();
        return id;
    }

    private UUID eggsInsteadOf(UUID item, int grams) {
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                insert into planned_item_alternative (id, item_id, alternative_order, food_id, quantity_amount, quantity_unit,
                                                      measure_name, measure_plural_name, measure_amount)
                select :id, :item, 0, id, :grams, 'GRAM', 'unidade', 'unidades', 45 from food where source_reference = :egg
                """).param("id", id).param("item", item).param("grams", grams).param("egg", EGG).update();
        return id;
    }
}
