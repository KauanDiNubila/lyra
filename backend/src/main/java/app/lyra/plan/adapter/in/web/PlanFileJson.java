package app.lyra.plan.adapter.in.web;

import app.lyra.food.domain.Nutrients;
import app.lyra.plan.domain.PlanFile;
import app.lyra.plan.domain.PlanFileAlternative;
import app.lyra.plan.domain.PlanFileFood;
import app.lyra.plan.domain.PlanFileItem;
import app.lyra.plan.domain.PlanFileMeal;
import app.lyra.shared.domain.InvalidInputException;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;

record PlanFileJson(Integer version, String name, TargetsJson targets, List<PlanFileMealJson> meals) {

    private static final int VERSION = 1;

    static PlanFileJson from(PlanFile file) {
        return new PlanFileJson(VERSION, file.name(), TargetsJson.from(file.targets()),
                file.meals().stream().map(PlanFileMealJson::from).toList());
    }

    PlanFile toDomain() {
        if (version == null || version != VERSION) {
            throw new InvalidInputException("Only version " + VERSION + " of the plan file is supported");
        }
        return new PlanFile(name, targets == null ? null : targets.toDomain(),
                meals == null ? null : meals.stream().map(meal -> required(meal, "every meal needs its data").toDomain()).toList());
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record PlanFileMealJson(String name, LocalTime time, List<PlanFileItemJson> items) {

        static PlanFileMealJson from(PlanFileMeal meal) {
            return new PlanFileMealJson(meal.name(), meal.time(), meal.items().stream().map(PlanFileItemJson::from).toList());
        }

        PlanFileMeal toDomain() {
            return new PlanFileMeal(name, time,
                    items == null ? null : items.stream().map(item -> required(item, "every item needs its data").toDomain()).toList());
        }
    }

    record PlanFileItemJson(PlanFileFoodJson food, QuantityJson quantity, List<PlanFileAlternativeJson> alternatives) {

        static PlanFileItemJson from(PlanFileItem item) {
            return new PlanFileItemJson(PlanFileFoodJson.from(item.food()), QuantityJson.from(item.quantity()),
                    item.alternatives().stream().map(PlanFileAlternativeJson::from).toList());
        }

        PlanFileItem toDomain() {
            List<PlanFileAlternative> fileAlternatives = alternatives == null
                    ? List.of()
                    : alternatives.stream().map(alternative -> required(alternative, "every alternative needs its data").toDomain()).toList();
            return new PlanFileItem(food == null ? null : food.toDomain(), quantity == null ? null : quantity.toDomain(), fileAlternatives);
        }
    }

    record PlanFileAlternativeJson(PlanFileFoodJson food, QuantityJson quantity) {

        static PlanFileAlternativeJson from(PlanFileAlternative alternative) {
            return new PlanFileAlternativeJson(PlanFileFoodJson.from(alternative.food()), QuantityJson.from(alternative.quantity()));
        }

        PlanFileAlternative toDomain() {
            return new PlanFileAlternative(food == null ? null : food.toDomain(), quantity == null ? null : quantity.toDomain());
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record PlanFileFoodJson(Integer taco, String barcode, String name, QuantityJson referenceAmount, PlanFileNutrientsJson nutrients) {

        static PlanFileFoodJson from(PlanFileFood food) {
            return new PlanFileFoodJson(food.taco(), food.barcode(), food.name(),
                    food.referenceAmount() == null ? null : QuantityJson.from(food.referenceAmount()),
                    food.nutrients() == null ? null : PlanFileNutrientsJson.from(food.nutrients()));
        }

        PlanFileFood toDomain() {
            return new PlanFileFood(taco, barcode, name, referenceAmount == null ? null : referenceAmount.toDomain(),
                    nutrients == null ? null : nutrients.toDomain());
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record PlanFileNutrientsJson(
            BigDecimal kcal,
            BigDecimal protein,
            BigDecimal carbohydrate,
            BigDecimal fat,
            BigDecimal fiber,
            BigDecimal sodium) {

        static PlanFileNutrientsJson from(Nutrients nutrients) {
            return new PlanFileNutrientsJson(nutrients.kcal(), nutrients.protein(), nutrients.carbohydrate(), nutrients.fat(),
                    nutrients.fiber(), nutrients.sodium());
        }

        Nutrients toDomain() {
            return new Nutrients(kcal, protein, carbohydrate, fat, fiber, sodium);
        }
    }

    private static <T> T required(T value, String message) {
        if (value == null) {
            throw new InvalidInputException(message);
        }
        return value;
    }
}
