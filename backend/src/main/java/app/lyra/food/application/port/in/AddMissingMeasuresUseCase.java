package app.lyra.food.application.port.in;

import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.shared.domain.UserId;

import java.util.List;

public interface AddMissingMeasuresUseCase {

    void addMissing(UserId userId, List<HouseholdMeasure> candidates);
}
