package app.lyra.food.application.port.out;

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
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

public interface FoodRepositoryContract {

    AtomicInteger LAST_TEST_TACO_NUMBER = new AtomicInteger();

    FoodRepository repository();

    UserId owner();

    UserId otherOwner();

    void seedTaco(Food food);

    void seedCatalog(Food food);

    void seedMeasure(HouseholdMeasure measure);

    @Test
    default void findsFoodsMatchingEveryTermIgnoringAccentsAndCase() {
        saveCustom("Quimera Feijão Preto", "Quimera Feijão Branco", "Quimera Arroz");

        assertThat(names(search("QUIMERA feijao"))).containsExactlyInAnyOrder("Quimera Feijão Preto", "Quimera Feijão Branco");
    }

    @Test
    default void returnsNothingWhenNoFoodMatches() {
        saveCustom("Quimera Arroz");

        assertThat(search("quimera feijao")).isEmpty();
    }

    @Test
    default void returnsAtMostTheRequestedNumberOfFoods() {
        IntStream.range(0, 5).forEach(i -> saveCustom("Quimera bolo " + i));

        assertThat(repository().search(owner(), FoodSearchQuery.of("quimera bolo"), 3)).hasSize(3);
    }

    @Test
    default void listsCustomFoodsBeforeTacoFoods() {
        seedTaco(food("Quimera curto", FoodSource.TACO));
        repository().save(owner(), food("Quimera personalizado com nome bem mais longo", FoodSource.CUSTOM));

        assertThat(names(search("quimera"))).containsExactly("Quimera personalizado com nome bem mais longo", "Quimera curto");
    }

    @Test
    default void listsShorterNamesFirstAndLeavesTheOrderOfEqualLengthsOpen() {
        saveCustom("Quimera b", "Quimera ab cd", "Quimera a");

        List<String> names = names(search("quimera"));

        assertThat(names.subList(0, 2)).containsExactlyInAnyOrder("Quimera a", "Quimera b");
        assertThat(names.get(2)).isEqualTo("Quimera ab cd");
    }

    @Test
    default void savedFoodComesBackWithTheSameValuesIncludingUnknownNutrients() {
        Quantity onePortion = new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION);
        Nutrients nutrients = new Nutrients(new BigDecimal("590.5"), new BigDecimal("13"), new BigDecimal("98.25"),
                new BigDecimal("16"), null, new BigDecimal("0.123456"));
        Food saved = Food.custom("Quimera milkshake de morango", onePortion, nutrients);

        repository().save(owner(), saved);
        Food found = search("quimera milkshake").getFirst();

        assertThat(found).isEqualTo(saved);
        assertThat(found.getName()).isEqualTo(saved.getName());
        assertThat(found.getSource()).isEqualTo(FoodSource.CUSTOM);
        assertThat(found.getReferenceAmount()).isEqualTo(onePortion);
        assertThat(found.getNutrients()).isEqualTo(nutrients);
    }

    @Test
    default void findsASavedFoodById() {
        Food saved = food("Quimera por id", FoodSource.CUSTOM);
        repository().save(owner(), saved);

        Food found = repository().findById(owner(), saved.getId()).orElseThrow();

        assertThat(found).isEqualTo(saved);
        assertThat(found.getName()).isEqualTo("Quimera por id");
        assertThat(found.getReferenceAmount()).isEqualTo(saved.getReferenceAmount());
        assertThat(found.getNutrients()).isEqualTo(saved.getNutrients());
    }

    @Test
    default void findsNothingForAnUnknownId() {
        assertThat(repository().findById(owner(), UUID.randomUUID())).isEmpty();
    }

    @Test
    default void findsOnlyTheRequestedFoodsAndIgnoresUnknownIds() {
        Food first = food("Quimera lote um", FoodSource.CUSTOM);
        Food second = food("Quimera lote dois", FoodSource.CUSTOM);
        Food notRequested = food("Quimera lote tres", FoodSource.CUSTOM);
        repository().save(owner(), first);
        repository().save(owner(), second);
        repository().save(owner(), notRequested);

        List<Food> found = repository().findAllById(owner(), List.of(first.getId(), second.getId(), UUID.randomUUID()));

        assertThat(found).containsExactlyInAnyOrder(first, second);
        assertThat(names(found)).containsExactlyInAnyOrder("Quimera lote um", "Quimera lote dois");
    }

    @Test
    default void findsNothingWhenNoIdIsRequested() {
        repository().save(owner(), food("Quimera sem pedido", FoodSource.CUSTOM));

        assertThat(repository().findAllById(owner(), List.of())).isEmpty();
    }

    @Test
    default void percentSignInATermIsTakenLiterally() {
        saveCustom("Quimera 100% natural", "Quimera 100 de laranja");

        List<Food> found = repository().search(owner(), new FoodSearchQuery(List.of("quimera", "100%")), 20);

        assertThat(names(found)).containsExactly("Quimera 100% natural");
    }

    @Test
    default void underscoreInATermIsTakenLiterally() {
        saveCustom("Quimera_integral", "Quimera integral");

        List<Food> found = repository().search(owner(), new FoodSearchQuery(List.of("quimera_integral")), 20);

        assertThat(names(found)).containsExactly("Quimera_integral");
    }

    @Test
    default void backslashInATermIsTakenLiterally() {
        saveCustom("Quimera a\\b", "Quimera ab");

        List<Food> found = repository().search(owner(), new FoodSearchQuery(List.of("quimera", "a\\b")), 20);

        assertThat(names(found)).containsExactly("Quimera a\\b");
    }

    @Test
    default void anotherUsersCustomFoodIsInvisible() {
        Food mine = food("Quimera privado", FoodSource.CUSTOM);
        repository().save(owner(), mine);

        assertThat(repository().findById(otherOwner(), mine.getId())).isEmpty();
        assertThat(repository().findAllById(otherOwner(), List.of(mine.getId()))).isEmpty();
        assertThat(repository().search(otherOwner(), FoodSearchQuery.of("quimera privado"), 20)).isEmpty();
        assertThat(repository().findById(owner(), mine.getId())).isPresent();
    }


    @Test
    default void refusesToSaveAFoodThatIsNotCustom() {
        Food taco = food("Quimera taco", FoodSource.TACO);

        assertThatThrownBy(() -> repository().save(owner(), taco)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    default void listsOnlyTheCustomFoodsOfTheUserByName() {
        repository().save(owner(), food("Quimera b", FoodSource.CUSTOM));
        repository().save(owner(), food("Quimera a", FoodSource.CUSTOM));
        repository().save(otherOwner(), food("Quimera dele", FoodSource.CUSTOM));
        seedTaco(food("Quimera taco", FoodSource.TACO));

        assertThat(names(repository().findCustom(owner()))).containsExactly("Quimera a", "Quimera b");
    }

    @Test
    default void findsNothingForAnUnknownBarcode() {
        assertThat(repository().findByBarcode(new Barcode("7891000100103"))).isEmpty();
    }

    @Test
    default void aSavedProductIsFoundByItsBarcodeAndVisibleToEveryUser() {
        Barcode barcode = new Barcode("7891000100103");
        Food product = food("Quimera biscoito", FoodSource.OPEN_FOOD_FACTS);

        Food saved = repository().saveProduct(barcode, new Product(product, List.of()));

        assertThat(saved).isEqualTo(product);
        assertThat(repository().findByBarcode(barcode)).contains(product);
        assertThat(repository().findById(owner(), product.getId())).contains(product);
        assertThat(repository().findById(otherOwner(), product.getId())).contains(product);
        assertThat(names(repository().search(otherOwner(), FoodSearchQuery.of("quimera biscoito"), 20)))
                .containsExactly("Quimera biscoito");
    }

    @Test
    default void savingTheSameBarcodeAgainKeepsTheFirstProduct() {
        Barcode barcode = new Barcode("7891000100103");
        Food first = food("Quimera primeiro", FoodSource.OPEN_FOOD_FACTS);
        repository().saveProduct(barcode, new Product(first, List.of()));

        Food second = repository().saveProduct(barcode, new Product(food("Quimera segundo", FoodSource.OPEN_FOOD_FACTS), List.of()));

        assertThat(second).isEqualTo(first);
        assertThat(repository().findByBarcode(barcode).orElseThrow().getName()).isEqualTo("Quimera primeiro");
        assertThat(names(repository().search(owner(), FoodSearchQuery.of("quimera"), 20))).containsExactly("Quimera primeiro");
    }

    @Test
    default void twoBarcodesAreTwoProducts() {
        Food first = food("Quimera um", FoodSource.OPEN_FOOD_FACTS);
        Food second = food("Quimera dois", FoodSource.OPEN_FOOD_FACTS);
        repository().saveProduct(new Barcode("7891000100103"), new Product(first, List.of()));
        repository().saveProduct(new Barcode("7891000100110"), new Product(second, List.of()));

        assertThat(repository().findByBarcode(new Barcode("7891000100110"))).contains(second);
    }

    @Test
    default void refusesToSaveAsAProductAFoodThatIsNotFromTheOpenFoodFacts() {
        Food custom = food("Quimera caseiro", FoodSource.CUSTOM);

        assertThatThrownBy(() -> repository().saveProduct(new Barcode("7891000100103"), new Product(custom, List.of())))
                .isInstanceOf(IllegalArgumentException.class);
    }
    @Test
    default void findsATacoFoodByItsNumberAndKeepsTheNumberAsItsReference() {
        Food taco = food("Quimera numerado", FoodSource.TACO);
        seedTaco(taco);
        int number = Integer.parseInt(taco.getReference());

        Food found = repository().findTaco(number).orElseThrow();

        assertThat(found).isEqualTo(taco);
        assertThat(found.getReference()).isEqualTo(taco.getReference());
        assertThat(repository().findTaco(number + 1)).isEmpty();
    }

    @Test
    default void findsACatalogFoodByItsSlugAndKeepsTheSlugAsItsReference() {
        Food whopper = food("Quimera do catalogo", FoodSource.CATALOG);
        seedCatalog(whopper);

        Food found = repository().findCatalog(whopper.getReference()).orElseThrow();

        assertThat(found).isEqualTo(whopper);
        assertThat(found.getSource()).isEqualTo(FoodSource.CATALOG);
        assertThat(found.getReference()).isEqualTo(whopper.getReference());
        assertThat(repository().findCatalog(whopper.getReference() + "-x")).isEmpty();
        assertThat(names(repository().search(otherOwner(), FoodSearchQuery.of("quimera do catalogo"), 20)))
                .containsExactly("Quimera do catalogo");
    }

    @Test
    default void aSavedProductTakesItsBarcodeAsItsReferenceAndACustomFoodHasNone() {
        Barcode barcode = new Barcode("7891000100110");
        Food product = food("Quimera produto", FoodSource.OPEN_FOOD_FACTS);
        Food custom = food("Quimera caseira", FoodSource.CUSTOM);
        Food saved = repository().saveProduct(barcode, new Product(product, List.of()));
        repository().save(owner(), custom);

        assertThat(product.getReference()).isNull();
        assertThat(saved.getReference()).isEqualTo("7891000100110");
        assertThat(repository().findByBarcode(barcode).orElseThrow().getReference()).isEqualTo("7891000100110");
        assertThat(repository().findById(owner(), custom.getId()).orElseThrow().getReference()).isNull();
    }

    @Test
    default void aSavedProductKeepsItsMeasuresAsSeededMeasuresVisibleToEveryUser() {
        Food product = food("Quimera fatiada", FoodSource.OPEN_FOOD_FACTS);
        Measure slice = new Measure("fatia", "fatias", new BigDecimal("12.5"));

        Food saved = repository().saveProduct(new Barcode("7891000100103"), new Product(product, List.of(slice)));

        for (UserId user : List.of(owner(), otherOwner())) {
            List<HouseholdMeasure> found = repository().findMeasures(user, List.of(saved.getId()));
            assertThat(found).extracting(measure -> measure.measure().name()).containsExactly("fatia");
            assertThat(found).extracting(HouseholdMeasure::own).containsExactly(false);
        }
    }

    @Test
    default void savingTheMeasuresOfAProductAgainDoesNotRepeatAMeasureWithTheSameName() {
        Food product = food("Quimera repetida", FoodSource.OPEN_FOOD_FACTS);
        Measure slice = new Measure("fatia", "fatias", new BigDecimal("12.5"));
        Food saved = repository().saveProduct(new Barcode("7891000100103"), new Product(product, List.of()));

        repository().saveProductMeasures(saved, List.of(slice));
        repository().saveProductMeasures(saved, List.of(new Measure("Fatia", "Fatias", new BigDecimal("20"))));

        assertThat(repository().findMeasures(owner(), List.of(saved.getId()))).hasSize(1);
    }

    @Test
    default void tacoFoodsAreVisibleToEveryUser() {
        Food taco = food("Quimera publico", FoodSource.TACO);
        seedTaco(taco);

        assertThat(repository().findById(otherOwner(), taco.getId())).isPresent();
        assertThat(repository().findAllById(otherOwner(), List.of(taco.getId()))).containsExactly(taco);
        assertThat(names(repository().search(otherOwner(), FoodSearchQuery.of("quimera publico"), 20)))
                .containsExactly("Quimera publico");
    }

    @Test
    default void findsTheSeededMeasuresAndTheOwnOnesOfEachUserBySize() {
        Food bread = food("Quimera pão", FoodSource.TACO);
        seedTaco(bread);
        HouseholdMeasure slice = new HouseholdMeasure(UUID.randomUUID(), bread.getId(), measure("fatia", "25"), false);
        seedMeasure(slice);
        HouseholdMeasure loaf = HouseholdMeasure.create(bread.getId(), measure("pão", "500"));
        HouseholdMeasure crumb = HouseholdMeasure.create(bread.getId(), measure("migalha", "1"));
        repository().saveMeasure(owner(), loaf);
        repository().saveMeasure(otherOwner(), crumb);

        assertThat(repository().findMeasures(owner(), List.of(bread.getId()))).containsExactly(slice, loaf);
        assertThat(repository().findMeasures(otherOwner(), List.of(bread.getId())))
                .containsExactly(crumb, slice);
    }

    @Test
    default void listsOnlyTheMeasuresTheUserCreated() {
        Food bread = food("Quimera pão", FoodSource.TACO);
        seedTaco(bread);
        seedMeasure(new HouseholdMeasure(UUID.randomUUID(), bread.getId(), measure("fatia", "25"), false));
        HouseholdMeasure loaf = HouseholdMeasure.create(bread.getId(), measure("pão", "500"));
        HouseholdMeasure crumb = HouseholdMeasure.create(bread.getId(), measure("migalha", "1"));
        repository().saveMeasure(owner(), loaf);
        repository().saveMeasure(owner(), crumb);
        repository().saveMeasure(otherOwner(), HouseholdMeasure.create(bread.getId(), measure("casca", "10")));

        assertThat(repository().findOwnMeasures(owner())).containsExactly(crumb, loaf);
    }

    @Test
    default void findsNoMeasureWithoutFoods() {
        assertThat(repository().findMeasures(owner(), List.of())).isEmpty();
    }

    @Test
    default void deletesOnlyAMeasureOfTheUserOnTheGivenFood() {
        Food bread = food("Quimera pão", FoodSource.TACO);
        seedTaco(bread);
        HouseholdMeasure seeded = new HouseholdMeasure(UUID.randomUUID(), bread.getId(), measure("fatia", "25"), false);
        seedMeasure(seeded);
        HouseholdMeasure own = HouseholdMeasure.create(bread.getId(), measure("pão", "500"));
        repository().saveMeasure(owner(), own);

        assertThat(repository().deleteMeasure(otherOwner(), bread.getId(), own.id())).isFalse();
        assertThat(repository().deleteMeasure(owner(), bread.getId(), seeded.id())).isFalse();
        assertThat(repository().deleteMeasure(owner(), UUID.randomUUID(), own.id())).isFalse();
        assertThat(repository().deleteMeasure(owner(), bread.getId(), own.id())).isTrue();
        assertThat(repository().findMeasures(owner(), List.of(bread.getId()))).containsExactly(seeded);
    }

    private static Measure measure(String name, String amount) {
        return new Measure(name, name + "s", new BigDecimal(amount));
    }

    private List<Food> search(String query) {
        return repository().search(owner(), FoodSearchQuery.of(query), 20);
    }

    private void saveCustom(String... names) {
        for (String name : names) {
            repository().save(owner(), food(name, FoodSource.CUSTOM));
        }
    }

    private static Food food(String name, FoodSource source) {
        Quantity hundredGrams = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
        Nutrients nutrients = new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null);
        String reference = switch (source) {
            case TACO -> String.valueOf(-LAST_TEST_TACO_NUMBER.incrementAndGet());
            case CATALOG -> "test-" + LAST_TEST_TACO_NUMBER.incrementAndGet();
            case CUSTOM, OPEN_FOOD_FACTS -> null;
        };
        return new Food(UUID.randomUUID(), name, source, hundredGrams, nutrients, reference);
    }

    private static List<String> names(List<Food> foods) {
        return foods.stream().map(Food::getName).toList();
    }
}
