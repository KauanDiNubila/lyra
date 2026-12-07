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
    void everyKindOfFoodKeepsItsName() {
        PlanFileFood rice = new PlanFileFood.Taco(3, "Arroz, tipo 1, cozido");
        PlanFileFood biscuit = new PlanFileFood.Product("7891000100103", "Biscoito");
        PlanFileFood whey = new PlanFileFood.Custom("Whey", HUNDRED_GRAMS, NUTRIENTS);
        PlanFileFood whopper = new PlanFileFood.Catalog("bk-whopper", "Whopper (Burger King)");

        assertThat(rice.name()).isEqualTo("Arroz, tipo 1, cozido");
        assertThat(biscuit.name()).isEqualTo("Biscoito");
        assertThat(whey.name()).isEqualTo("Whey");
        assertThat(whopper.name()).isEqualTo("Whopper (Burger King)");
    }

    @Test
    void aCustomFoodNeedsANameAReferenceAmountAndNutrients() {
        String message = "A custom food of the plan file needs a name, a reference amount and nutrients";

        assertThatThrownBy(() -> new PlanFileFood.Custom(null, HUNDRED_GRAMS, NUTRIENTS))
                .isInstanceOf(InvalidInputException.class).hasMessage(message);
        assertThatThrownBy(() -> new PlanFileFood.Custom("Whey", null, NUTRIENTS))
                .isInstanceOf(InvalidInputException.class).hasMessage(message);
        assertThatThrownBy(() -> new PlanFileFood.Custom("Whey", HUNDRED_GRAMS, null))
                .isInstanceOf(InvalidInputException.class).hasMessage(message);
    }
}
