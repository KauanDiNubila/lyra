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

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record PlanFileItemJson(PlanFileFoodJson food, QuantityJson quantity, MeasureJson measure,
                            List<PlanFileAlternativeJson> alternatives) {

        static PlanFileItemJson from(PlanFileItem item) {
            return new PlanFileItemJson(PlanFileFoodJson.from(item.food()), QuantityJson.from(item.quantity()),
                    MeasureJson.from(item.measure()), item.alternatives().stream().map(PlanFileAlternativeJson::from).toList());
        }

        PlanFileItem toDomain() {
            List<PlanFileAlternative> fileAlternatives = alternatives == null
                    ? List.of()
                    : alternatives.stream().map(alternative -> required(alternative, "every alternative needs its data").toDomain()).toList();
            return new PlanFileItem(food == null ? null : food.toDomain(), quantity == null ? null : quantity.toDomain(),
                    MeasureJson.toDomain(measure), fileAlternatives);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record PlanFileAlternativeJson(PlanFileFoodJson food, QuantityJson quantity, MeasureJson measure) {

        static PlanFileAlternativeJson from(PlanFileAlternative alternative) {
            return new PlanFileAlternativeJson(PlanFileFoodJson.from(alternative.food()), QuantityJson.from(alternative.quantity()),
                    MeasureJson.from(alternative.measure()));
        }

        PlanFileAlternative toDomain() {
            return new PlanFileAlternative(food == null ? null : food.toDomain(), quantity == null ? null : quantity.toDomain(),
                    MeasureJson.toDomain(measure));
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record PlanFileFoodJson(Integer taco, String barcode, String catalog, String name, QuantityJson referenceAmount, PlanFileNutrientsJson nutrients) {

        static PlanFileFoodJson from(PlanFileFood food) {
            return switch (food) {
                case PlanFileFood.Taco taco -> new PlanFileFoodJson(taco.number(), null, null, taco.name(), null, null);
                case PlanFileFood.Product product -> new PlanFileFoodJson(null, product.barcode(), null, product.name(), null, null);
                case PlanFileFood.Catalog item -> new PlanFileFoodJson(null, null, item.slug(), item.name(), null, null);
                case PlanFileFood.Custom custom -> new PlanFileFoodJson(null, null, null, custom.name(),
                        QuantityJson.from(custom.referenceAmount()), PlanFileNutrientsJson.from(custom.nutrients()));
            };
        }

        PlanFileFood toDomain() {
            int kinds = (taco != null ? 1 : 0) + (barcode != null ? 1 : 0) + (catalog != null ? 1 : 0) + (nutrients != null ? 1 : 0);
            if (kinds != 1) {
                throw new InvalidInputException("A food of the plan file needs exactly one of taco, barcode, catalog or nutrients");
            }
            if (taco != null) {
                return new PlanFileFood.Taco(taco, name);
            }
            if (barcode != null) {
                return new PlanFileFood.Product(barcode, name);
            }
            if (catalog != null) {
                return new PlanFileFood.Catalog(catalog, name);
            }
            return new PlanFileFood.Custom(name, referenceAmount == null ? null : referenceAmount.toDomain(), nutrients.toDomain());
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
