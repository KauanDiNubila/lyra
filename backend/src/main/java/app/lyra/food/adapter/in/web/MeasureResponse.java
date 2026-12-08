package app.lyra.food.adapter.in.web;

import app.lyra.food.domain.HouseholdMeasure;

import java.math.BigDecimal;
import java.util.UUID;

record MeasureResponse(UUID id, String name, String pluralName, BigDecimal amount, boolean own) {

    static MeasureResponse from(HouseholdMeasure measure) {
        return new MeasureResponse(measure.id(), measure.measure().name(), measure.measure().pluralName(),
                measure.measure().amount(), measure.own());
    }
}
