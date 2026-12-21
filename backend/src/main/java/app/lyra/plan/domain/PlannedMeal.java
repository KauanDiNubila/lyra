package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.time.LocalTime;
import java.util.List;

public record PlannedMeal(String name, LocalTime time, List<PlannedItem> items, String notes) {

    private static final int MAX_NAME_LENGTH = 50;
    private static final int MAX_NOTES_LENGTH = 500;

    public PlannedMeal {
        name = name == null ? "" : name.trim();
        if (name.isEmpty() || name.length() > MAX_NAME_LENGTH) {
            throw new InvalidInputException("Meal name must have between 1 and " + MAX_NAME_LENGTH + " characters");
        }
        if (items == null || items.isEmpty()) {
            throw new InvalidInputException("A meal needs at least one item");
        }
        items = List.copyOf(items);
        notes = notes == null || notes.isBlank() ? null : notes.trim();
        if (notes != null && notes.length() > MAX_NOTES_LENGTH) {
            throw new InvalidInputException("Meal notes must have at most " + MAX_NOTES_LENGTH + " characters");
        }
    }
}
