package app.lyra.plan.adapter.in.web;

import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
class PlanResponseFactory {

    private final FindFoodsByIdsUseCase findFoods;

    PlanResponse of(UserId userId, DietPlan plan) {
        Map<UUID, Food> foods = findFoods.findByIds(userId, plan.foodIds());
        return new PlanResponse(
                plan.getId(),
                plan.getName(),
                plan.isActive(),
                plan.getPeriod() == null ? null : plan.getPeriod().startsOn(),
                plan.getPeriod() == null ? null : plan.getPeriod().endsOn(),
                TargetsJson.from(plan.getTargets()),
                plan.getMeals().stream().map(meal -> mealOf(meal, foods)).toList());
    }

    private PlanResponse.PlanMealResponse mealOf(PlannedMeal meal, Map<UUID, Food> foods) {
        return new PlanResponse.PlanMealResponse(
                meal.name(),
                meal.time(),
                meal.items().stream().map(item -> itemOf(item, foods)).toList(),
                meal.notes());
    }

    private PlanResponse.PlanItemResponse itemOf(PlannedItem item, Map<UUID, Food> foods) {
        Food food = foods.get(item.foodId());
        return new PlanResponse.PlanItemResponse(
                item.foodId(),
                food.getName(),
                QuantityJson.from(item.quantity()),
                MeasureJson.from(item.measure()),
                item.alternatives().stream().map(alternative -> alternativeOf(alternative, foods)).toList(),
                QuantityJson.from(food.getReferenceAmount()),
                NutrientsJson.from(food.getNutrients()));
    }

    private PlanResponse.PlanAlternativeResponse alternativeOf(PlannedAlternative alternative, Map<UUID, Food> foods) {
        Food food = foods.get(alternative.foodId());
        return new PlanResponse.PlanAlternativeResponse(
                alternative.foodId(), food.getName(), QuantityJson.from(alternative.quantity()),
                MeasureJson.from(alternative.measure()), QuantityJson.from(food.getReferenceAmount()),
                NutrientsJson.from(food.getNutrients()));
    }
}
