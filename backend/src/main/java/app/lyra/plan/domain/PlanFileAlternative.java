package app.lyra.plan.domain;

import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;

public record PlanFileAlternative(PlanFileFood food, Quantity quantity) {

    public PlanFileAlternative {
        if (food == null) {
            throw new InvalidInputException("Every alternative of the plan file needs a food");
        }
    }
}
