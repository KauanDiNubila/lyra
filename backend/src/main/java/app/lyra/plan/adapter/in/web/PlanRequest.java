package app.lyra.plan.adapter.in.web;

import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

record PlanRequest(String name, TargetsJson targets, List<PlanMealRequest> meals, LocalDate startsOn, LocalDate endsOn) {

    PlanPeriod toPeriod() {
        if (startsOn == null && endsOn == null) {
            return null;
        }
        return new PlanPeriod(startsOn, endsOn);
    }

    DailyTargets toTargets() {
        return required(targets, "targets are required").toDomain();
    }

    List<PlannedMeal> toMeals() {
        return required(meals, "meals are required").stream()
                .map(meal -> required(meal, "every meal needs its data").toDomain())
                .toList();
    }

    record PlanMealRequest(String name, LocalTime time, List<PlanItemRequest> items, String notes) {

        PlannedMeal toDomain() {
            List<PlannedItem> plannedItems = items == null
                    ? null
                    : items.stream().map(item -> required(item, "every item needs its data").toDomain()).toList();
            return new PlannedMeal(name, time, plannedItems, notes);
        }
    }

    record PlanItemRequest(UUID foodId, QuantityJson quantity, MeasureJson measure, List<PlanAlternativeRequest> alternatives) {

        PlannedItem toDomain() {
            List<PlannedAlternative> plannedAlternatives = alternatives == null
                    ? List.of()
                    : alternatives.stream().map(alternative -> required(alternative, "every alternative needs its data").toDomain()).toList();
            return new PlannedItem(foodId, quantity == null ? null : quantity.toDomain(), MeasureJson.toDomain(measure), plannedAlternatives);
        }
    }

    record PlanAlternativeRequest(UUID foodId, QuantityJson quantity, MeasureJson measure) {

        PlannedAlternative toDomain() {
            return new PlannedAlternative(foodId, quantity == null ? null : quantity.toDomain(), MeasureJson.toDomain(measure));
        }
    }

    private static <T> T required(T value, String message) {
        if (value == null) {
            throw new InvalidInputException(message);
        }
        return value;
    }
}
