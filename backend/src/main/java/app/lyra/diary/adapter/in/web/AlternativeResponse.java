package app.lyra.diary.adapter.in.web;

import app.lyra.diary.domain.Alternative;

import java.util.UUID;

record AlternativeResponse(UUID foodId, String foodName, QuantityJson quantity, MacrosJson macros) {

    static AlternativeResponse from(Alternative alternative) {
        return new AlternativeResponse(alternative.foodId(), alternative.foodName(), QuantityJson.from(alternative.quantity()),
                MacrosJson.from(alternative.macros()));
    }
}
