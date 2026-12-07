package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FoodTest {

    private static final Quantity HUNDRED_GRAMS = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
    private static final Nutrients RICE = new Nutrients(
            new BigDecimal("128.3"), new BigDecimal("2.5"), new BigDecimal("28.1"), new BigDecimal("0.2"), null, null);

    @Test
    void onlyAFoodMeasuredInGramsOrMillilitersAcceptsHouseholdMeasures() {
        Quantity onePortion = new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION);
        Quantity hundredMilliliters = new Quantity(new BigDecimal("100"), MeasurementUnit.MILLILITER);

        assertThat(Food.custom("Arroz", HUNDRED_GRAMS, RICE).acceptsMeasures()).isTrue();
        assertThat(Food.custom("Leite", hundredMilliliters, RICE).acceptsMeasures()).isTrue();
        assertThat(Food.custom("Rap10", onePortion, RICE).acceptsMeasures()).isFalse();
    }

    @Test
    void customFoodGetsAnIdAndTheCustomSource() {
        Food food = Food.custom("  Arroz da casa  ", HUNDRED_GRAMS, RICE);

        assertThat(food.getId()).isNotNull();
        assertThat(food.getSource()).isEqualTo(FoodSource.CUSTOM);
        assertThat(food.getName()).isEqualTo("Arroz da casa");
        assertThat(food.getReferenceAmount()).isEqualTo(HUNDRED_GRAMS);
        assertThat(food.getNutrients()).isEqualTo(RICE);
    }

    @Test
    void keepsTheReferenceOfItsSourceAndACustomFoodHasNone() {
        Food taco = new Food(UUID.randomUUID(), "Arroz", FoodSource.TACO, HUNDRED_GRAMS, RICE, "3");

        assertThat(taco.getReference()).isEqualTo("3");
        assertThat(Food.custom("Arroz", HUNDRED_GRAMS, RICE).getReference()).isNull();
    }

    @Test
    void foodsWithTheSameIdAreEqual() {
        UUID id = UUID.randomUUID();

        Food first = new Food(id, "Arroz", FoodSource.TACO, HUNDRED_GRAMS, RICE);
        Food second = new Food(id, "Outro nome", FoodSource.CUSTOM, HUNDRED_GRAMS, RICE);

        assertThat(first).isEqualTo(second).hasSameHashCodeAs(second);
        assertThat(first).isNotEqualTo(Food.custom("Arroz", HUNDRED_GRAMS, RICE));
    }

    @Test
    void nameMustHaveBetweenTwoAndTwoHundredCharacters() {
        assertThatThrownBy(() -> Food.custom(" a ", HUNDRED_GRAMS, RICE)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> Food.custom(null, HUNDRED_GRAMS, RICE)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> Food.custom("x".repeat(201), HUNDRED_GRAMS, RICE)).isInstanceOf(InvalidInputException.class);
        assertThat(Food.custom("x".repeat(200), HUNDRED_GRAMS, RICE).getName()).hasSize(200);
        assertThat(Food.custom(" ab ", HUNDRED_GRAMS, RICE).getName()).isEqualTo("ab");
    }

    @Test
    void referenceAmountMustBePositive() {
        Quantity zero = new Quantity(BigDecimal.ZERO, MeasurementUnit.GRAM);

        assertThatThrownBy(() -> Food.custom("Arroz", zero, RICE))
                .isInstanceOf(InvalidInputException.class)
                .hasMessageContaining("positive");
    }

    @Test
    void requiredPartsMustBePresent() {
        UUID id = UUID.randomUUID();

        assertThatThrownBy(() -> new Food(null, "Arroz", FoodSource.TACO, HUNDRED_GRAMS, RICE)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new Food(id, "Arroz", null, HUNDRED_GRAMS, RICE)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new Food(id, "Arroz", FoodSource.TACO, null, RICE)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new Food(id, "Arroz", FoodSource.TACO, HUNDRED_GRAMS, null)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void hasTheSameDataAsAnotherFoodWithTheSameNameIgnoringCaseAmountAndNutrients() {
        Food rice = Food.custom("Arroz", HUNDRED_GRAMS, RICE);

        assertThat(rice.hasSameDataAs(Food.custom(" arroz ", new Quantity(new BigDecimal("100.0"), MeasurementUnit.GRAM), RICE))).isTrue();
        assertThat(rice.hasSameDataAs(Food.custom("Arroz integral", HUNDRED_GRAMS, RICE))).isFalse();
        assertThat(rice.hasSameDataAs(Food.custom("Arroz", new Quantity(new BigDecimal("50"), MeasurementUnit.GRAM), RICE))).isFalse();
        assertThat(rice.hasSameDataAs(Food.custom("Arroz", HUNDRED_GRAMS,
                new Nutrients(BigDecimal.TEN, RICE.protein(), RICE.carbohydrate(), RICE.fat(), RICE.fiber(), RICE.sodium())))).isFalse();
    }

    @Test
    void aTacoFoodGivesItsTacoNumberAndOtherFoodsRefuse() {
        Food taco = new Food(UUID.randomUUID(), "Arroz", FoodSource.TACO, HUNDRED_GRAMS, RICE, "3");
        Food custom = Food.custom("Arroz", HUNDRED_GRAMS, RICE);

        assertThat(taco.tacoNumber()).isEqualTo(3);
        assertThatThrownBy(custom::tacoNumber).isInstanceOf(IllegalStateException.class);
    }
}
