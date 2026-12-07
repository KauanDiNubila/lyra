package app.lyra.plan.domain;

import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlanFileFoodTest {

    private static final Quantity HUNDRED_GRAMS = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
    private static final Nutrients NUTRIENTS = new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null);

    @Test
    void aTacoFoodIsFoundByItsNumber() {
        PlanFileFood rice = PlanFileFood.taco(3, "Arroz, tipo 1, cozido");

        assertThat(rice.isTaco()).isTrue();
        assertThat(rice.isProduct()).isFalse();
        assertThat(rice.taco()).isEqualTo(3);
    }

    @Test
    void aProductIsFoundByItsBarcode() {
        PlanFileFood biscuit = PlanFileFood.product("7891000100103", "Biscoito");

        assertThat(biscuit.isProduct()).isTrue();
        assertThat(biscuit.isTaco()).isFalse();
    }

    @Test
    void aCustomFoodCarriesItsOwnData() {
        PlanFileFood whey = PlanFileFood.custom("Whey", HUNDRED_GRAMS, NUTRIENTS);

        assertThat(whey.isTaco()).isFalse();
        assertThat(whey.isProduct()).isFalse();
        assertThat(whey.nutrients()).isEqualTo(NUTRIENTS);
    }

    @Test
    void needsExactlyOneKindOfFood() {
        String message = "A food of the plan file needs exactly one of taco, barcode or nutrients";

        assertThatThrownBy(() -> new PlanFileFood(null, null, "Arroz", null, null))
                .isInstanceOf(InvalidInputException.class).hasMessage(message);
        assertThatThrownBy(() -> new PlanFileFood(3, "7891000100103", "Arroz", null, null))
                .isInstanceOf(InvalidInputException.class).hasMessage(message);
        assertThatThrownBy(() -> new PlanFileFood(3, null, "Arroz", HUNDRED_GRAMS, NUTRIENTS))
                .isInstanceOf(InvalidInputException.class).hasMessage(message);
    }

    @Test
    void aCustomFoodNeedsANameAndAReferenceAmount() {
        String message = "A custom food of the plan file needs a name and a reference amount";

        assertThatThrownBy(() -> PlanFileFood.custom(null, HUNDRED_GRAMS, NUTRIENTS))
                .isInstanceOf(InvalidInputException.class).hasMessage(message);
        assertThatThrownBy(() -> PlanFileFood.custom("Whey", null, NUTRIENTS))
                .isInstanceOf(InvalidInputException.class).hasMessage(message);
    }
}
