package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DecimalLimitTest {

    @ParameterizedTest
    @ValueSource(strings = {"0", "39943.203", "33.3333333333", "0.0393700787401575", "1E+3", "9999999999",
            "1.7763568394002505E-17", "1E-100"})
    void acceptsWhatFoodDataNeeds(String value) {
        assertThatCode(() -> DecimalLimit.check(new BigDecimal(value), "The value")).doesNotThrowAnyException();
    }

    @ParameterizedTest
    @ValueSource(strings = {"10000000000", "1E+10", "1E131000", "1E2147483647", "1E-101",
            "1E-16383", "1E-2147483647"})
    void refusesTooManyDigitsOnEitherSideOfThePoint(String value) {
        assertThatThrownBy(() -> DecimalLimit.check(new BigDecimal(value), "The value"))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("The value must have at most 10 digits before the decimal point and 100 after it");
    }
}
