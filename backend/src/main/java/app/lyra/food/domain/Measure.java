package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.math.BigDecimal;

public record Measure(String name, String pluralName, BigDecimal amount) {

    private static final int MAX_NAME_LENGTH = 40;

    public Measure {
        name = validName(name, "name");
        pluralName = validName(pluralName, "plural name");
        if (amount == null || amount.signum() <= 0) {
            throw new InvalidInputException("A household measure must be worth more than zero");
        }
    }

    public boolean hasName(String other) {
        return other != null && name.equalsIgnoreCase(other.trim());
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
