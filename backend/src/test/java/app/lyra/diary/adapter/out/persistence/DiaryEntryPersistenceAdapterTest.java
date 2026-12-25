package app.lyra.diary.adapter.out.persistence;

import app.lyra.TestcontainersConfiguration;
import app.lyra.TestUsers;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.application.port.out.DiaryEntryRepositoryContract;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.shared.domain.UserId;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import java.sql.Connection;
import javax.sql.DataSource;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.flywaydb.core.api.migration.Context;
import org.flywaydb.core.api.configuration.Configuration;
import db.migration.R__Sync_taco_names;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({TestcontainersConfiguration.class, DiaryEntryPersistenceAdapter.class})
class DiaryEntryPersistenceAdapterTest implements DiaryEntryRepositoryContract {

    @Autowired
    private DiaryEntryPersistenceAdapter adapter;

    @Autowired
    private JdbcClient jdbc;

    @Autowired
    private DataSource dataSource;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private UserId owner;
    private UserId otherOwner;

    @BeforeEach
    void createTheUsers() {
        owner = TestUsers.insert(jdbc);
        otherOwner = TestUsers.insert(jdbc);
    }

    @Override
    public UserId owner() {
        return owner;
    }

    @Override
    public UserId otherOwner() {
        return otherOwner;
    }

    @Override
    public DiaryEntryRepository repository() {
        return adapter;
    }

    @Override
    public UUID savedFoodId() {
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                        insert into food (id, user_id, name, search_name, source, reference_amount, reference_unit, kcal, protein, carbohydrate, fat)
                        values (:id, :user, 'Arroz', 'arroz', 'CUSTOM', 100, 'GRAM', 1, 1, 1, 1)
                        """)
                .param("id", id)
                .param("user", owner.value())
                .update();
        return id;
    }

    @AfterEach
    void removeWhatTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void addsALargeDayWithFewRoundTripsToTheDatabase() {
        UUID foodId = savedFoodId();
        List<DiaryEntry> day = IntStream.range(0, 300)
                .mapToObj(slot -> planEntry(DATE, "Almoço", foodId, foodId, slot, "100"))
                .toList();
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);
        statistics.clear();

        adapter.addAll(owner, day);

        assertThat(statistics.getPrepareStatementCount()).isLessThanOrEqualTo(10);
        assertThat(adapter.findByDate(owner, DATE)).hasSize(300);
    }

    @Test
    void theTacoNamesSyncRenamesTheCopiesOfTacoFoodsAndLeavesTheOthers() throws Exception {
        String old = "Nome antigo";
        insertEntryNamed(old, "select id from food where source_reference = 'taco:52'", "Almoço");
        insertEntryNamed(old, "select id from food where id = '" + savedFoodId() + "'", "Ceia");
        Connection connection = DataSourceUtils.getConnection(dataSource);

        new R__Sync_taco_names().migrate(new Context() {
            @Override
            public Configuration getConfiguration() {
                return null;
            }

            @Override
            public Connection getConnection() {
                return connection;
            }
        });

        assertThat(namesKeptBy("Almoço")).isEqualTo("Pão de forma integral|Pão de forma integral");
        assertThat(namesKeptBy("Ceia")).isEqualTo(old + "|" + old);
    }

    private void insertEntryNamed(String name, String foodIdQuery, String meal) {
        jdbc.sql("""
                        insert into diary_entry (id, user_id, entry_date, meal_name, food_id, food_name, reference_amount,
                            reference_unit, kcal, protein, carbohydrate, fat, quantity_amount, quantity_unit, planned_slot,
                            planned_food_id, planned_food_name, planned_quantity_amount, planned_quantity_unit, planned_kcal,
                            planned_protein, planned_carbohydrate, planned_fat)
                        select :id, :user, date '2026-12-14', :meal, f.id, :name, 100, 'GRAM', 1, 1, 1, 1, 50, 'GRAM',
                            :slot, f.id, :name, 50, 'GRAM', 1, 1, 1, 1 from food f where f.id = (%s)
                        """.formatted(foodIdQuery))
                .param("id", UUID.randomUUID())
                .param("user", owner.value())
                .param("meal", meal)
                .param("name", name)
                .param("slot", meal.length())
                .update();
    }

    private String namesKeptBy(String meal) {
        return jdbc.sql("select food_name || '|' || planned_food_name from diary_entry where user_id = :user and meal_name = :meal")
                .param("user", owner.value())
                .param("meal", meal)
                .query(String.class)
                .single();
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void rejectsAnEntryOfAFoodThatDoesNotExist() {
        DiaryEntry entry = entry(DATE, "Almoço", "100", nutrients(null, null));
        DiaryEntry orphan = new DiaryEntry(entry.getId(), DATE, "Almoço", UUID.randomUUID(), "Arroz",
                entry.getFoodReference(), entry.getNutrients(), entry.getQuantity());

        assertThatThrownBy(() -> adapter.save(owner, orphan)).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void rejectsTwoEntriesOfTheSameDateForTheSameSlot() {
        UUID foodId = savedFoodId();
        adapter.save(owner, planEntry(DATE, "Almoço", foodId, foodId, 0, "150"));
        DiaryEntry again = planEntry(DATE, "Ceia", foodId, foodId, 0, "100");

        assertThatThrownBy(() -> adapter.save(owner, again))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("diary_entry_user_id_entry_date_planned_slot_idx");
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void acceptsTheSameSlotOnAnotherDate() {
        UUID foodId = savedFoodId();
        adapter.save(owner, planEntry(DATE, "Almoço", foodId, foodId, 0, "150"));

        assertThatCode(() -> adapter.save(owner, planEntry(DATE.plusDays(1), "Almoço", foodId, foodId, 0, "150")))
                .doesNotThrowAnyException();
    }


    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void acceptsTheSameSlotOfTheSameDateForAnotherUser() {
        UUID foodId = savedFoodId();
        adapter.save(owner, planEntry(DATE, "Almoço", foodId, foodId, 0, "150"));

        assertThatCode(() -> adapter.save(otherOwner, planEntry(DATE, "Almoço", foodId, foodId, 0, "150")))
                .doesNotThrowAnyException();
    }
    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void rejectsAPlannedFoodThatDoesNotExist() {
        UUID foodId = savedFoodId();
        DiaryEntry entry = planEntry(DATE, "Almoço", foodId, UUID.randomUUID(), 0, "150");

        assertThatThrownBy(() -> adapter.save(owner, entry))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("diary_entry_planned_food_id_fkey");
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void refusesAQuantityOfZeroOutsideThePlan() {
        UUID foodId = savedFoodId();

        assertThatThrownBy(() -> insertRow(foodId, "0", ""))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("diary_entry_quantity_amount_check");
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void refusesHalfOfThePlannedColumns() {
        UUID foodId = savedFoodId();

        assertThatThrownBy(() -> insertRow(foodId, "1", ", planned_slot", ", 0"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("diary_entry_planned_all_or_none_check");
    }

    private void insertRow(UUID foodId, String quantity, String extraColumns) {
        insertRow(foodId, quantity, extraColumns, "");
    }

    private void insertRow(UUID foodId, String quantity, String extraColumns, String extraValues) {
        jdbc.sql("""
                        insert into diary_entry (id, user_id, entry_date, meal_name, food_id, food_name, reference_amount,
                            reference_unit, kcal, protein, carbohydrate, fat, quantity_amount, quantity_unit%s)
                        values (:id, :user, :date, 'Almoço', :food, 'Arroz', 100, 'GRAM', 1, 1, 1, 1, %s, 'GRAM'%s)
                        """.formatted(extraColumns, quantity, extraValues))
                .param("id", UUID.randomUUID())
                .param("user", owner.value())
                .param("date", DATE)
                .param("food", foodId)
                .update();
    }
}
