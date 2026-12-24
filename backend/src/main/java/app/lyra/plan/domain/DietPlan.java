package app.lyra.plan.domain;

import app.lyra.food.domain.Measure;
import app.lyra.shared.domain.InvalidInputException;
import lombok.EqualsAndHashCode;
import lombok.Getter;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Getter
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class DietPlan {

    private static final int MAX_NAME_LENGTH = 100;
    private static final int MAX_FOODS = 300;

    @EqualsAndHashCode.Include
    private final UUID id;
    private final String name;
    private final DailyTargets targets;
    private final List<PlannedMeal> meals;
    private final boolean active;
    private final PlanPeriod period;

    public DietPlan(UUID id, String name, DailyTargets targets, List<PlannedMeal> meals, boolean active, PlanPeriod period) {
        if (id == null || name == null || targets == null || meals == null) {
            throw new InvalidInputException("id, name, targets and meals are required");
        }
        String trimmed = name.trim();
        if (trimmed.isEmpty() || trimmed.length() > MAX_NAME_LENGTH) {
            throw new InvalidInputException("Plan name must have between 1 and " + MAX_NAME_LENGTH + " characters");
        }
        if (meals.isEmpty()) {
            throw new InvalidInputException("A plan needs at least one meal");
        }
        if (meals.stream().map(PlannedMeal::name).distinct().count() != meals.size()) {
            throw new InvalidInputException("Meal names must be different inside a plan");
        }
        requireAtMostMaxFoods(meals.stream()
                .flatMap(meal -> meal.items().stream())
                .mapToInt(item -> 1 + item.alternatives().size())
                .sum());
        this.id = id;
        this.name = trimmed;
        this.targets = targets;
        this.meals = List.copyOf(meals);
        this.active = active;
        this.period = period;
    }

    public static DietPlan create(String name, DailyTargets targets, List<PlannedMeal> meals) {
        return new DietPlan(UUID.randomUUID(), name, targets, meals, false, null);
    }

    static void requireAtMostMaxFoods(int foods) {
        if (foods > MAX_FOODS) {
            throw new InvalidInputException("A plan can have at most " + MAX_FOODS + " foods, alternatives included");
        }
    }

    public DietPlan withContent(String newName, DailyTargets newTargets, List<PlannedMeal> newMeals) {
        return new DietPlan(id, newName, newTargets, newMeals, active, period);
    }

    public DietPlan withPeriod(PlanPeriod newPeriod) {
        return new DietPlan(id, name, targets, meals, active, newPeriod);
    }

    public boolean covers(LocalDate date) {
        return period != null && period.covers(date);
    }

    public Set<UUID> foodIds() {
        return meals.stream()
                .flatMap(meal -> meal.items().stream())
                .flatMap(item -> Stream.concat(Stream.of(item.foodId()), item.alternatives().stream().map(PlannedAlternative::foodId)))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    public List<Measure> storedMeasuresOf(UUID foodId) {
        List<Measure> stored = new ArrayList<>();
        for (PlannedMeal meal : meals) {
            for (PlannedItem item : meal.items()) {
                if (item.foodId().equals(foodId) && item.measure() != null) {
                    stored.add(item.measure());
                }
                for (PlannedAlternative alternative : item.alternatives()) {
                    if (alternative.foodId().equals(foodId) && alternative.measure() != null) {
                        stored.add(alternative.measure());
                    }
                }
            }
        }
        return stored;
    }

    public DietPlan activated() {
        return new DietPlan(id, name, targets, meals, true, period);
    }

    public DietPlan deactivated() {
        return new DietPlan(id, name, targets, meals, false, period);
    }
}
