package app.lyra.food.adapter.out.persistence;

import app.lyra.TestcontainersConfiguration;
import app.lyra.TestUsers;
import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.application.port.out.FoodRepositoryContract;
import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSearchQuery;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Product;
import app.lyra.food.domain.Quantity;
import app.lyra.food.domain.SearchText;
import app.lyra.shared.domain.UserId;
import db.migration.R__Sync_catalog_foods;
import db.migration.R__Sync_household_measures;
import org.flywaydb.core.api.configuration.Configuration;
import org.flywaydb.core.api.migration.Context;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({TestcontainersConfiguration.class, FoodPersistenceAdapter.class})
class FoodPersistenceAdapterTest implements FoodRepositoryContract {

    @Autowired
    private FoodPersistenceAdapter adapter;

    @Autowired
    private JdbcClient jdbc;

    @Autowired
    private DataSource dataSource;

    private UserId owner;
    private UserId otherOwner;

    @BeforeEach
    void createTheUsers() {
        owner = TestUsers.insert(jdbc);
        otherOwner = TestUsers.insert(jdbc);
    }

    @Override
    public void seedTaco(Food food) {
        jdbc.sql("""
                        insert into food (id, name, search_name, source, source_reference, reference_amount, reference_unit,
                            kcal, protein, carbohydrate, fat)
                        values (:id, :name, :searchName, 'TACO', :reference, 100, 'GRAM', 1, 1, 1, 1)
                        """)
                .param("id", food.getId())
                .param("name", food.getName())
                .param("searchName", SearchText.normalize(food.getName()))
                .param("reference", "taco:" + food.getReference())
                .update();
    }

    @Override
    public void seedCatalog(Food food) {
        insertCatalog(food, false);
    }

    @Override
    public void seedMeasure(HouseholdMeasure measure) {
        jdbc.sql("""
                        insert into household_measure (id, food_id, name, plural_name, amount, source_url, checked_on)
                        values (:id, :food, :name, :pluralName, :amount, 'https://example.com', current_date)
                        """)
                .param("id", measure.id())
                .param("food", measure.foodId())
                .param("name", measure.measure().name())
                .param("pluralName", measure.measure().pluralName())
                .param("amount", measure.measure().amount())
                .update();
    }

    @Test
    void theMeasuresSyncRemovesOldSeededMeasuresAndKeepsTheOnesOfOpenFoodFacts() throws Exception {
        UUID silverBanana = UUID.nameUUIDFromBytes("taco:182".getBytes(StandardCharsets.UTF_8));
        Measure slice = new Measure("fatia", "fatias", new BigDecimal("15"));
        Food ham = adapter.saveProduct(new Barcode("7891000100103"), new Product(
                new Food(UUID.randomUUID(), "Presunto", FoodSource.OPEN_FOOD_FACTS, new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM),
                        new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null), "7891000100103"),
                List.of(slice), "https://example.com"));
        seedMeasure(new HouseholdMeasure(UUID.randomUUID(), silverBanana, new Measure("cacho", "cachos", new BigDecimal("900")), false));
        assertThat(adapter.findMeasures(owner, List.of(ham.getId(), silverBanana))).hasSize(3);
        Connection connection = DataSourceUtils.getConnection(dataSource);

        new R__Sync_household_measures().migrate(new Context() {
            @Override
            public Configuration getConfiguration() {
                return null;
            }

            @Override
            public Connection getConnection() {
                return connection;
            }
        });

        assertThat(adapter.findMeasures(owner, List.of(ham.getId()))).extracting(found -> found.measure().name())
                .containsExactly("fatia");
        assertThat(adapter.findMeasures(owner, List.of(silverBanana))).extracting(found -> found.measure().name())
                .containsExactly("unidade");
    }

    @Test
    void theSeededMeasuresOfTheMeasuresFileAreInTheDatabase() {
        UUID silverBanana = UUID.nameUUIDFromBytes("taco:182".getBytes(StandardCharsets.UTF_8));

        assertThat(adapter.findMeasures(owner, List.of(silverBanana)))
                .extracting(HouseholdMeasure::measure, HouseholdMeasure::own)
                .containsExactly(tuple(
                        new Measure("unidade", "unidades", new BigDecimal("75")), false));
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
    public FoodRepository repository() {
        return adapter;
    }

    private void insertCatalog(Food food, boolean discontinued) {
        jdbc.sql("""
                        insert into food (id, name, search_name, source, source_reference, reference_amount, reference_unit,
                            kcal, protein, carbohydrate, fat, discontinued)
                        values (:id, :name, :searchName, 'CATALOG', :reference, :amount, :unit, 1, 1, 1, 1, :discontinued)
                        """)
                .param("id", food.getId())
                .param("name", food.getName())
                .param("searchName", SearchText.normalize(food.getName()))
                .param("reference", "catalog:" + food.getReference())
                .param("amount", food.getReferenceAmount().amount())
                .param("unit", food.getReferenceAmount().unit().name())
                .param("discontinued", discontinued)
                .update();
    }

    @AfterEach
    void removeFoodsCreatedByTheTest() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void twoRequestsStoringTheSameProductAtTheSameTimeKeepASingleRow() throws Exception {
        int rounds = 40;
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            for (int round = 1; round <= rounds; round++) {
                Barcode barcode = new Barcode(String.format("%014d", round));
                CyclicBarrier bothAreReady = new CyclicBarrier(2);
                Callable<Food> store = () -> {
                    Food product = new Food(UUID.randomUUID(), "Quimera corrida", FoodSource.OPEN_FOOD_FACTS,
                            new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM),
                            new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));
                    bothAreReady.await();
                    return adapter.saveProduct(barcode, new Product(product, List.of(), null));
                };
                Future<Food> first = pool.submit(store);
                Future<Food> second = pool.submit(store);

                assertThat(second.get().getId()).isEqualTo(first.get().getId());
            }
        }

        assertThat(jdbc.sql("select count(*) from food where source_reference like 'off:%'").query(Integer.class).single())
                .isEqualTo(rounds);
    }

    @Test
    void searchHidesADiscontinuedCatalogFoodThatPlansStillFindById() {
        Food discontinued = new Food(UUID.randomUUID(), "Quimera fora do cardapio", FoodSource.CATALOG,
                new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION),
                new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null), "test-fora");
        insertCatalog(discontinued, true);

        assertThat(adapter.search(owner, FoodSearchQuery.of("quimera fora do cardapio"), 20)).isEmpty();
        assertThat(adapter.findById(owner, discontinued.getId())).contains(discontinued);
        assertThat(adapter.findCatalog("test-fora")).contains(discontinued);
    }

    @Test
    void catalogMigrationLoadsEveryRowOfTheCatalogFiles() {
        Integer count = jdbc.sql("select count(*) from food where source = 'CATALOG'").query(Integer.class).single();

        assertThat(count).isEqualTo(R__Sync_catalog_foods.rows().size());
        for (R__Sync_catalog_foods.CatalogRow row : R__Sync_catalog_foods.rows()) {
            Food stored = adapter.findCatalog(row.slug()).orElseThrow();
            assertThat(stored.getName()).isEqualTo(row.food().getName());
            assertThat(stored.getNutrients().sameValuesAs(row.food().getNutrients())).isTrue();
            assertThat(stored.getReferenceAmount().sameAs(row.food().getReferenceAmount())).isTrue();
        }
    }

    @Test
    void catalogSyncDiscontinuesARowThatLeftTheCatalogFiles() throws Exception {
        Food removed = new Food(UUID.randomUUID(), "Quimera removida do arquivo", FoodSource.CATALOG,
                new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION),
                new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null), "test-removida");
        insertCatalog(removed, false);
        Connection connection = DataSourceUtils.getConnection(dataSource);

        new R__Sync_catalog_foods().migrate(new Context() {
            @Override
            public Configuration getConfiguration() {
                return null;
            }

            @Override
            public Connection getConnection() {
                return connection;
            }
        });

        assertThat(adapter.search(owner, FoodSearchQuery.of("quimera removida do arquivo"), 20)).isEmpty();
        assertThat(adapter.findCatalog("test-removida")).contains(removed);
        assertThat(adapter.search(owner, FoodSearchQuery.of("whopper duplo"), 20))
                .extracting(Food::getReference).contains("bk-whopper-duplo");
    }

    @Test
    void tacoMigrationSeedsTheImportedFoods() {
        Integer count = jdbc.sql("select count(*) from food where source = 'TACO'").query(Integer.class).single();

        assertThat(count).isEqualTo(592);
    }

    @Test
    void tacoFoodsAreFoundByTheShownNameAndByTheNameOfTheTable() {
        assertThat(adapter.search(owner, FoodSearchQuery.of("pao de forma integral"), 1))
                .extracting(Food::getName).containsExactly("Pão de forma integral");
        assertThat(adapter.search(owner, FoodSearchQuery.of("pao trigo integral"), 1))
                .extracting(Food::getName).containsExactly("Pão de forma integral");
    }

    @Test
    void tacoFoodsKeepTheirPublishedValues() {
        Food rice = adapter.search(owner, FoodSearchQuery.of("arroz tipo 1 cozido"), 1).getFirst();

        assertThat(rice.getName()).isEqualTo("Arroz branco cozido (tipo 1)");
        assertThat(rice.getSource()).isEqualTo(FoodSource.TACO);
        assertThat(rice.getReferenceAmount().amount()).isEqualByComparingTo("100");
        assertThat(rice.getReferenceAmount().unit()).isEqualTo(MeasurementUnit.GRAM);
        assertThat(rice.getNutrients().kcal()).isEqualByComparingTo("128.2585");
        assertThat(rice.getNutrients().protein()).isEqualByComparingTo("2.5208");
        assertThat(rice.getNutrients().carbohydrate()).isEqualByComparingTo("28.0598");
        assertThat(rice.getNutrients().fat()).isEqualByComparingTo("0.227");
        assertThat(rice.getNutrients().fiber()).isEqualByComparingTo("1.561");
        assertThat(rice.getNutrients().sodium()).isEqualByComparingTo("1.2007");
    }
}
