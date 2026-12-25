package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.util.List;
import java.util.stream.Stream;

public record PlanFile(String name, DailyTargets targets, List<PlanFileMeal> meals) {

    public PlanFile {
        if (targets == null) {
            throw new InvalidInputException("targets are required");
        }
        if (meals == null) {
            throw new InvalidInputException("meals are required");
        }
        meals = List.copyOf(meals);
        DietPlan.requireAtMostMaxFoods(meals.stream()
                .flatMap(meal -> meal.items().stream())
                .mapToInt(item -> 1 + item.alternatives().size())
                .sum());
    }

    public List<PlanFileFood> foods() {
        return meals.stream()
                .flatMap(meal -> meal.items().stream())
                .flatMap(item -> Stream.concat(Stream.of(item.food()), item.alternatives().stream().map(PlanFileAlternative::food)))
                .distinct()
                .toList();
    }

    public List<PlanFileFood.Custom> customFoods() {
        return foods().stream()
                .filter(PlanFileFood.Custom.class::isInstance)
                .map(PlanFileFood.Custom.class::cast)
                .toList();
    }
}
