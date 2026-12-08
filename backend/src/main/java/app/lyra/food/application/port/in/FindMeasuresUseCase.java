package app.lyra.food.application.port.in;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.shared.domain.UserId;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface FindMeasuresUseCase {

    Map<UUID, List<HouseholdMeasure>> findMeasures(UserId userId, Collection<UUID> foodIds);

    default Measure findNamed(UserId userId, Food food, String name, List<Measure> kept) {
        List<HouseholdMeasure> measures = findMeasures(userId, List.of(food.getId())).getOrDefault(food.getId(), List.of());
        return HouseholdMeasure.required(measures, kept, food, name);
    }
}
