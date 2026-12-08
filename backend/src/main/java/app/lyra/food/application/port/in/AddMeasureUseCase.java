package app.lyra.food.application.port.in;

import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.shared.domain.UserId;

import java.util.UUID;

public interface AddMeasureUseCase {

    HouseholdMeasure add(UserId userId, UUID foodId, Measure measure);
}
