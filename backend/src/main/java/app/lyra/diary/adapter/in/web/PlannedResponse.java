package app.lyra.diary.adapter.in.web;

import app.lyra.diary.domain.Planned;

import java.util.UUID;

record PlannedResponse(UUID foodId, String foodName, QuantityJson quantity, MeasureJson measure, MacrosJson macros) {

    static PlannedResponse from(Planned planned) {
        return new PlannedResponse(planned.foodId(), planned.foodName(), QuantityJson.from(planned.quantity()),
                MeasureJson.from(planned.measure()), MacrosJson.from(planned.macros()));
    }
}
