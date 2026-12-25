package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.math.BigDecimal;

public final class DecimalLimit {

    private static final int MAX_INTEGER_DIGITS = 10;
    private static final int MAX_DECIMAL_PLACES = 100;

    private DecimalLimit() {
    }

    public static void check(BigDecimal value, String name) {
        long integerDigits = (long) value.precision() - value.scale();
        if (integerDigits > MAX_INTEGER_DIGITS || value.scale() > MAX_DECIMAL_PLACES) {
            throw new InvalidInputException(name + " must have at most " + MAX_INTEGER_DIGITS
                    + " digits before the decimal point and " + MAX_DECIMAL_PLACES + " after it");
        }
    }
}
