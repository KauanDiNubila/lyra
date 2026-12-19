package app.lyra.food.adapter.out.openfoodfacts;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;

final class OpenFoodFactsTypicalSlice {

    private static final Map<String, BigDecimal> GRAMS_BY_CATEGORY = Map.of(
            "en:mortadella", new BigDecimal("15"),
            "en:hams", new BigDecimal("15"),
            "en:sliced-mozzarellas", new BigDecimal("20"),
            "en:sliced-cheeses", new BigDecimal("15"),
            "en:sliced-breads", new BigDecimal("25"));

    private OpenFoodFactsTypicalSlice() {
    }

    static Optional<Measure> toMeasure(JsonNode categories, MeasurementUnit unit) {
        if (unit != MeasurementUnit.GRAM || !categories.isArray()) {
            return Optional.empty();
        }
        for (JsonNode tag : categories) {
            BigDecimal grams = GRAMS_BY_CATEGORY.get(tag.asString());
            if (grams != null) {
                return Optional.of(new Measure("fatia", "fatias", grams));
            }
        }
        return Optional.empty();
    }
}
