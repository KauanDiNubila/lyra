package app.lyra.plan.domain;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;

import java.util.List;
import java.util.UUID;

public record PlannedItem(UUID foodId, Quantity quantity, Measure measure, List<PlannedAlternative> alternatives) {

    private static final int MAX_ALTERNATIVES = 10;

    public PlannedItem {
        if (foodId == null || quantity == null) {
            throw new InvalidInputException("A planned item needs a food and a quantity");
        }
        if (quantity.amount().signum() == 0) {
            throw new InvalidInputException("The planned quantity must be positive");
        }
        alternatives = alternatives == null ? List.of() : List.copyOf(alternatives);
        if (alternatives.size() > MAX_ALTERNATIVES) {
            throw new InvalidInputException("An item can have at most " + MAX_ALTERNATIVES + " alternatives");
        }
        long distinctFoods = alternatives.stream().map(PlannedAlternative::foodId).filter(id -> !id.equals(foodId)).distinct().count();
        if (distinctFoods != alternatives.size()) {
            throw new InvalidInputException("An alternative must be a food different from the item and from the other alternatives");
        }
    }

    public PlannedItem(UUID foodId, Quantity quantity, List<PlannedAlternative> alternatives) {
        this(foodId, quantity, null, alternatives);
    }

    public PlannedItem(UUID foodId, Quantity quantity) {
        this(foodId, quantity, null, List.of());
    }
}
