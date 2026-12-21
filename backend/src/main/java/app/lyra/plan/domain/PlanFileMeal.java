package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.time.LocalTime;
import java.util.List;

public record PlanFileMeal(String name, LocalTime time, List<PlanFileItem> items, String notes) {

    public PlanFileMeal {
        if (items == null) {
            throw new InvalidInputException("A meal needs at least one item");
        }
        items = List.copyOf(items);
    }
}
