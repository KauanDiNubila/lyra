package app.lyra.food.adapter.in.web;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.HouseholdMeasure;

import java.util.List;
import java.util.UUID;

record FoodResponse(UUID id, String name, FoodSource source, QuantityJson referenceAmount, NutrientsJson nutrients,
                    List<MeasureResponse> measures) {

    static FoodResponse from(Food food, List<HouseholdMeasure> measures) {
        return new FoodResponse(food.getId(), food.getName(), food.getSource(),
                QuantityJson.from(food.getReferenceAmount()), NutrientsJson.from(food.getNutrients()),
                measures.stream().map(MeasureResponse::from).toList());
    }
}
