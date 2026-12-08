package app.lyra.plan.domain;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;

import java.util.List;

public record PlanFileItem(PlanFileFood food, Quantity quantity, Measure measure, List<PlanFileAlternative> alternatives) {

    public PlanFileItem {
        if (food == null) {
            throw new InvalidInputException("Every item of the plan file needs a food");
        }
        alternatives = alternatives == null ? List.of() : List.copyOf(alternatives);
    }

    public PlanFileItem(PlanFileFood food, Quantity quantity, List<PlanFileAlternative> alternatives) {
        this(food, quantity, null, alternatives);
    }
}
