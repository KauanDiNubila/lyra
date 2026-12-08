package app.lyra.plan.domain;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;

public record PlanFileAlternative(PlanFileFood food, Quantity quantity, Measure measure) {

    public PlanFileAlternative {
        if (food == null) {
            throw new InvalidInputException("Every alternative of the plan file needs a food");
        }
    }

    public PlanFileAlternative(PlanFileFood food, Quantity quantity) {
        this(food, quantity, null);
    }
}
