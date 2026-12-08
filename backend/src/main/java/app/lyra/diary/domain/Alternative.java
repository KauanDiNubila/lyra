package app.lyra.diary.domain;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;

import java.util.UUID;

public record Alternative(UUID foodId, String foodName, Quantity quantity, Measure measure, Macros macros) {

    public static Alternative of(Food food, Quantity quantity, Measure measure) {
        return new Alternative(food.getId(), food.getName(), quantity, measure,
                DiaryEntry.macrosOf(food.getNutrients(), food.getReferenceAmount(), quantity));
    }
}
