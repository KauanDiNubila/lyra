package app.lyra.food.application.port.in;

import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.shared.domain.UserId;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface FindMeasuresUseCase {

    Map<UUID, List<HouseholdMeasure>> findMeasures(UserId userId, Collection<UUID> foodIds);
}
