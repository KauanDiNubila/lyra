package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class QuantityTest {

    @Test
    void zeroIsAllowedSoASkippedItemCanBeRecorded() {
        assertThat(new Quantity(BigDecimal.ZERO, MeasurementUnit.PORTION).amount()).isZero();
    }

    @Test
    void negativeAmountsAndMissingPartsAreRejected() {
        assertThatThrownBy(() -> new Quantity(new BigDecimal("-1"), MeasurementUnit.GRAM)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new Quantity(null, MeasurementUnit.GRAM)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new Quantity(BigDecimal.TEN, null)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void refusesAnAmountWithTooManyDigits() {
        assertThatThrownBy(() -> new Quantity(new BigDecimal("1E131000"), MeasurementUnit.GRAM))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Quantity amount must have at most 10 digits before the decimal point and 100 after it");
    }

    @Test
    void isTheSameAmountInTheSameUnitWhateverTheScale() {
        Quantity thirty = new Quantity(new BigDecimal("30"), MeasurementUnit.GRAM);

        assertThat(thirty.sameAs(new Quantity(new BigDecimal("30.0"), MeasurementUnit.GRAM))).isTrue();
        assertThat(thirty.sameAs(new Quantity(new BigDecimal("31"), MeasurementUnit.GRAM))).isFalse();
        assertThat(thirty.sameAs(new Quantity(new BigDecimal("30"), MeasurementUnit.MILLILITER))).isFalse();
    }
}
