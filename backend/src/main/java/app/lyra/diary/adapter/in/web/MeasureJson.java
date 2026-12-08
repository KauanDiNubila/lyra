package app.lyra.diary.adapter.in.web;

import app.lyra.food.domain.Measure;

import java.math.BigDecimal;

record MeasureJson(String name, String pluralName, BigDecimal amount) {

    static MeasureJson from(Measure measure) {
        return measure == null ? null : new MeasureJson(measure.name(), measure.pluralName(), measure.amount());
    }

    static String nameOf(MeasureJson json) {
        return json == null ? null : json.name();
    }
}
