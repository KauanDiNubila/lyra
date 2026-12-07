package app.lyra.plan.domain;

import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;

public sealed interface PlanFileFood {

    String name();

    record Taco(int number, String name) implements PlanFileFood {
    }

    record Product(String barcode, String name) implements PlanFileFood {
    }

    record Catalog(String slug, String name) implements PlanFileFood {
    }

    record Custom(String name, Quantity referenceAmount, Nutrients nutrients) implements PlanFileFood {

        public Custom {
            if (name == null || referenceAmount == null || nutrients == null) {
                throw new InvalidInputException("A custom food of the plan file needs a name, a reference amount and nutrients");
            }
        }
    }
}
