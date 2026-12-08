package app.lyra.diary.adapter.in.web;

import app.lyra.diary.domain.Alternative;

import java.util.UUID;

record AlternativeResponse(UUID foodId, String foodName, QuantityJson quantity, MeasureJson measure, MacrosJson macros) {

    static AlternativeResponse from(Alternative alternative) {
        return new AlternativeResponse(alternative.foodId(), alternative.foodName(), QuantityJson.from(alternative.quantity()),
                MeasureJson.from(alternative.measure()), MacrosJson.from(alternative.macros()));
    }
}
