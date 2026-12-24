package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;

@Component
@RequiredArgsConstructor
class PlanFoodChecker {

    private final FindFoodsByIdsUseCase findFoods;
    private final FindMeasuresUseCase findMeasures;

    DietPlan checked(UserId userId, DietPlan plan, Function<UUID, List<Measure>> keptMeasures) {
        Map<UUID, Food> foods = findFoods.findByIds(userId, plan.foodIds());
        Map<UUID, List<HouseholdMeasure>> measures = findMeasures.findMeasures(userId, plan.foodIds());
        List<PlannedMeal> meals = plan.getMeals().stream()
                .map(meal -> new PlannedMeal(meal.name(), meal.time(),
                        meal.items().stream().map(item -> checkedItem(item, foods, measures, keptMeasures)).toList(), meal.notes()))
                .toList();
        return plan.withContent(plan.getName(), plan.getTargets(), meals);
    }

    private static PlannedItem checkedItem(PlannedItem item, Map<UUID, Food> foods, Map<UUID, List<HouseholdMeasure>> measures,
                                           Function<UUID, List<Measure>> keptMeasures) {
        Food food = foods.get(item.foodId());
        checkUnit(food, item.quantity());
        List<PlannedAlternative> alternatives = item.alternatives().stream()
                .map(alternative -> {
                    Food alternativeFood = foods.get(alternative.foodId());
                    checkUnit(alternativeFood, alternative.quantity());
                    Measure measure = storedMeasure(alternativeFood, alternative.measure(), measures, keptMeasures);
                    return new PlannedAlternative(alternative.foodId(),
                            Measure.inWholesAndHalves(alternative.quantity(), alternative.measure(), measure), measure);
                })
                .toList();
        Measure measure = storedMeasure(food, item.measure(), measures, keptMeasures);
        return new PlannedItem(item.foodId(), Measure.inWholesAndHalves(item.quantity(), item.measure(), measure), measure, alternatives);
    }

    private static void checkUnit(Food food, Quantity quantity) {
        MeasurementUnit expected = food.getReferenceAmount().unit();
        if (quantity.unit() != expected) {
            throw new InvalidInputException("Quantity of " + food.getName() + " must be in " + expected);
        }
    }

    private static Measure storedMeasure(Food food, Measure requested, Map<UUID, List<HouseholdMeasure>> measures,
                                         Function<UUID, List<Measure>> keptMeasures) {
        if (requested == null) {
            return null;
        }
        return HouseholdMeasure.required(measures.getOrDefault(food.getId(), List.of()), keptMeasures.apply(food.getId()),
                food, requested.name());
    }
}
