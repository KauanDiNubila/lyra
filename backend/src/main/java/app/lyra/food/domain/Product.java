package app.lyra.food.domain;

import java.util.List;

public record Product(Food food, List<Measure> measures) {

    public Product {
        measures = List.copyOf(measures);
    }
}
