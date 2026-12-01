package app.lyra.diary.domain;

import app.lyra.shared.domain.NotFoundException;

import java.time.LocalDate;

public class MealNotFoundException extends NotFoundException {

    public MealNotFoundException(LocalDate date, String mealName) {
        super("No meal named " + mealName + " on " + date);
    }
}
