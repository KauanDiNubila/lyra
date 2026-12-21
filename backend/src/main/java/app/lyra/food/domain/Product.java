package app.lyra.food.domain;

import java.util.List;

public record Product(Food food, List<Measure> measures, String measuresSource) {

    public Product {
        measures = List.copyOf(measures);
        if (!measures.isEmpty() && (measuresSource == null || !measuresSource.startsWith("https://"))) {
            throw new IllegalArgumentException("The measures of a product need an https source");
        }
    }
}
