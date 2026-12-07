package app.lyra.food.adapter.in.web;

import app.lyra.food.domain.Measure;

import java.math.BigDecimal;

record MeasureRequest(String name, String pluralName, BigDecimal amount) {

    Measure toDomain() {
        return new Measure(name, pluralName, amount);
    }
}
