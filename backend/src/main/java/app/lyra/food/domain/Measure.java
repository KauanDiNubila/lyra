package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.math.BigDecimal;
import java.math.RoundingMode;

public record Measure(String name, String pluralName, BigDecimal amount) {

    private static final int MAX_NAME_LENGTH = 40;
    private static final BigDecimal TWO = BigDecimal.valueOf(2);
    private static final BigDecimal HALF = new BigDecimal("0.5");

    public Measure {
        name = validName(name, "name");
        pluralName = validName(pluralName, "plural name");
        if (amount == null || amount.signum() <= 0) {
            throw new InvalidInputException("A household measure must be worth more than zero");
        }
        DecimalLimit.check(amount, "The amount of a household measure");
    }

    public boolean hasName(String other) {
        return other != null && name.equalsIgnoreCase(other.trim());
    }

    public static Quantity inWholesAndHalves(Quantity quantity, Measure requested, Measure stored) {
        if (stored == null || quantity.amount().signum() == 0) {
            return quantity;
        }
        BigDecimal halves = quantity.amount().multiply(TWO).divide(requested.amount, 0, RoundingMode.HALF_UP).max(BigDecimal.ONE);
        return new Quantity(halves.multiply(HALF).multiply(stored.amount), quantity.unit());
    }

    private static String validName(String value, String field) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isEmpty() || trimmed.length() > MAX_NAME_LENGTH) {
            throw new InvalidInputException("The " + field + " of a household measure must have between 1 and "
                    + MAX_NAME_LENGTH + " characters");
        }
        return trimmed;
    }
}
