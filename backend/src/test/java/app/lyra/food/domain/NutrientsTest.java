package app.lyra.food.domain;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class NutrientsTest {

    private static final BigDecimal ONE = BigDecimal.ONE;
    private static final BigDecimal NEGATIVE = new BigDecimal("-0.1");
    private static final BigDecimal HUGE = new BigDecimal("1E131000");

    @Test
    void fiberAndSodiumMayBeUnknown() {
        Nutrients nutrients = new Nutrients(ONE, ONE, ONE, ONE, null, null);

        assertThat(nutrients.fiber()).isNull();
        assertThat(nutrients.sodium()).isNull();
    }

    @Test
    void zeroIsAValidValue() {
        BigDecimal zero = BigDecimal.ZERO;

        assertThat(new Nutrients(zero, zero, zero, zero, zero, zero).kcal()).isZero();
    }

    @Test
    void energyAndMacronutrientsAreRequired() {
        assertThatThrownBy(() -> new Nutrients(null, ONE, ONE, ONE, null, null)).hasMessage("kcal is required");
        assertThatThrownBy(() -> new Nutrients(ONE, null, ONE, ONE, null, null)).hasMessage("protein is required");
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, null, ONE, null, null)).hasMessage("carbohydrate is required");
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, ONE, null, null, null)).hasMessage("fat is required");
    }

    @Test
    void noValueMayBeNegative() {
        assertThatThrownBy(() -> new Nutrients(NEGATIVE, ONE, ONE, ONE, null, null)).hasMessage("kcal must not be negative");
        assertThatThrownBy(() -> new Nutrients(ONE, NEGATIVE, ONE, ONE, null, null)).hasMessage("protein must not be negative");
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, NEGATIVE, ONE, null, null)).hasMessage("carbohydrate must not be negative");
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, ONE, NEGATIVE, null, null)).hasMessage("fat must not be negative");
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, ONE, ONE, NEGATIVE, null)).hasMessage("fiber must not be negative");
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, ONE, ONE, null, NEGATIVE)).hasMessage("sodium must not be negative");
    }

    @Test
    void noValueMayHaveTooManyDigits() {
        String limit = " must have at most 10 digits before the decimal point and 100 after it";

        assertThatThrownBy(() -> new Nutrients(HUGE, ONE, ONE, ONE, null, null)).hasMessage("kcal" + limit);
        assertThatThrownBy(() -> new Nutrients(ONE, HUGE, ONE, ONE, null, null)).hasMessage("protein" + limit);
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, HUGE, ONE, null, null)).hasMessage("carbohydrate" + limit);
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, ONE, HUGE, null, null)).hasMessage("fat" + limit);
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, ONE, ONE, HUGE, null)).hasMessage("fiber" + limit);
        assertThatThrownBy(() -> new Nutrients(ONE, ONE, ONE, ONE, null, HUGE)).hasMessage("sodium" + limit);
    }

    @Test
    void hasTheSameValuesWhenEveryNutrientMatchesWhateverTheScaleAndUnknownMatchesOnlyUnknown() {
        Nutrients whey = nutrients("120", "24", "3", "1.5", null, "50");

        assertThat(whey.sameValuesAs(nutrients("120.00", "24", "3.0", "1.50", null, "50"))).isTrue();
        assertThat(whey.sameValuesAs(nutrients("121", "24", "3", "1.5", null, "50"))).isFalse();
        assertThat(whey.sameValuesAs(nutrients("120", "25", "3", "1.5", null, "50"))).isFalse();
        assertThat(whey.sameValuesAs(nutrients("120", "24", "4", "1.5", null, "50"))).isFalse();
        assertThat(whey.sameValuesAs(nutrients("120", "24", "3", "2", null, "50"))).isFalse();
        assertThat(whey.sameValuesAs(nutrients("120", "24", "3", "1.5", "1", "50"))).isFalse();
        assertThat(whey.sameValuesAs(nutrients("120", "24", "3", "1.5", null, "51"))).isFalse();
        assertThat(whey.sameValuesAs(nutrients("120", "24", "3", "1.5", null, null))).isFalse();
    }

    private static Nutrients nutrients(String kcal, String protein, String carbohydrate, String fat, String fiber, String sodium) {
        return new Nutrients(new BigDecimal(kcal), new BigDecimal(protein), new BigDecimal(carbohydrate), new BigDecimal(fat),
                fiber == null ? null : new BigDecimal(fiber), sodium == null ? null : new BigDecimal(sodium));
    }
}
