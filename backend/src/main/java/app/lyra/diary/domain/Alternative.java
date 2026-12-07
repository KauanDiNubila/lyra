package app.lyra.diary.domain;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.Quantity;

import java.util.UUID;

public record Alternative(UUID foodId, String foodName, Quantity quantity, Macros macros) {

    public static Alternative of(Food food, Quantity quantity) {
        return new Alternative(food.getId(), food.getName(), quantity,
                DiaryEntry.macrosOf(food.getNutrients(), food.getReferenceAmount(), quantity));
    }
}
