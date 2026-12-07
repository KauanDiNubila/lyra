package app.lyra.plan.domain;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;

import java.util.UUID;

public record PlannedAlternative(UUID foodId, Quantity quantity, Measure measure) {

    public PlannedAlternative {
        if (foodId == null || quantity == null) {
            throw new InvalidInputException("An alternative needs a food and a quantity");
        }
        if (quantity.amount().signum() == 0) {
            throw new InvalidInputException("The alternative quantity must be positive");
        }
    }

    public PlannedAlternative(UUID foodId, Quantity quantity) {
        this(foodId, quantity, null);
    }
}
