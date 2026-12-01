package app.lyra.diary.adapter.in.web;

import app.lyra.shared.domain.InvalidInputException;

record MarkMealEatenRequest(String mealName, Boolean eaten) {

    boolean requiredEaten() {
        if (eaten == null) {
            throw new InvalidInputException("eaten is required");
        }
        return eaten;
    }
}
