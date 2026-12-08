package app.lyra.food.domain;

import app.lyra.shared.domain.NotFoundException;

import java.util.UUID;

public class MeasureNotFoundException extends NotFoundException {

    public MeasureNotFoundException(UUID id) {
        super("Household measure not found: " + id);
    }
}
