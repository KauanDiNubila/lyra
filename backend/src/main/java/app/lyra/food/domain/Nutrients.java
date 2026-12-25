package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.math.BigDecimal;

public record Nutrients(
        BigDecimal kcal,
        BigDecimal protein,
        BigDecimal carbohydrate,
        BigDecimal fat,
        BigDecimal fiber,
        BigDecimal sodium) {

    public Nutrients {
        requirePresentAndNotNegative(kcal, "kcal");
        requirePresentAndNotNegative(protein, "protein");
        requirePresentAndNotNegative(carbohydrate, "carbohydrate");
        requirePresentAndNotNegative(fat, "fat");
        requireNotNegative(fiber, "fiber");
        requireNotNegative(sodium, "sodium");
    }

    public boolean sameValuesAs(Nutrients other) {
        return sameValue(kcal, other.kcal)
                && sameValue(protein, other.protein)
                && sameValue(carbohydrate, other.carbohydrate)
                && sameValue(fat, other.fat)
                && sameValue(fiber, other.fiber)
                && sameValue(sodium, other.sodium);
    }

    private static boolean sameValue(BigDecimal mine, BigDecimal theirs) {
        return mine == null ? theirs == null : theirs != null && mine.compareTo(theirs) == 0;
    }

    private static void requirePresentAndNotNegative(BigDecimal value, String name) {
        if (value == null) {
            throw new InvalidInputException(name + " is required");
        }
        requireNotNegative(value, name);
    }

    private static void requireNotNegative(BigDecimal value, String name) {
        if (value == null) {
            return;
        }
        if (value.signum() < 0) {
            throw new InvalidInputException(name + " must not be negative");
        }
        DecimalLimit.check(value, name);
    }
}
