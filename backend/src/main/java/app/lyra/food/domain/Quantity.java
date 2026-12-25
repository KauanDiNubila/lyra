package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.math.BigDecimal;

public record Quantity(BigDecimal amount, MeasurementUnit unit) {

    public Quantity {
        if (amount == null || amount.signum() < 0) {
            throw new InvalidInputException("Quantity amount must be zero or positive");
        }
        DecimalLimit.check(amount, "Quantity amount");
        if (unit == null) {
            throw new InvalidInputException("Quantity unit is required");
        }
    }

    public boolean sameAs(Quantity other) {
        return unit == other.unit && amount.compareTo(other.amount) == 0;
    }
}
