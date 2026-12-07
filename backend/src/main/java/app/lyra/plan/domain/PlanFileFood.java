package app.lyra.plan.domain;

import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;

public record PlanFileFood(Integer taco, String barcode, String name, Quantity referenceAmount, Nutrients nutrients) {

    public PlanFileFood {
        int kinds = (taco != null ? 1 : 0) + (barcode != null ? 1 : 0) + (nutrients != null ? 1 : 0);
        if (kinds != 1) {
            throw new InvalidInputException("A food of the plan file needs exactly one of taco, barcode or nutrients");
        }
        if (nutrients != null && (name == null || referenceAmount == null)) {
            throw new InvalidInputException("A custom food of the plan file needs a name and a reference amount");
        }
    }

    public static PlanFileFood taco(int number, String name) {
        return new PlanFileFood(number, null, name, null, null);
    }

    public static PlanFileFood product(String barcode, String name) {
        return new PlanFileFood(null, barcode, name, null, null);
    }

    public static PlanFileFood custom(String name, Quantity referenceAmount, Nutrients nutrients) {
        return new PlanFileFood(null, null, name, referenceAmount, nutrients);
    }

    public boolean isTaco() {
        return taco != null;
    }

    public boolean isProduct() {
        return barcode != null;
    }
}
