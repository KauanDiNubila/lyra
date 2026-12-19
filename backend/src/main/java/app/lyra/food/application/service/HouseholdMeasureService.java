package app.lyra.food.application.service;

import app.lyra.food.application.port.in.AddMeasureUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.application.port.in.ListOwnMeasuresUseCase;
import app.lyra.food.application.port.in.RemoveMeasureUseCase;
import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodNotFoundException;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasureNotFoundException;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
class HouseholdMeasureService implements FindMeasuresUseCase, ListOwnMeasuresUseCase, AddMeasureUseCase, RemoveMeasureUseCase {

    private final FoodRepository foodRepository;

    @Override
    public Map<UUID, List<HouseholdMeasure>> findMeasures(UserId userId, Collection<UUID> foodIds) {
        return HouseholdMeasure.preferOwn(foodRepository.findMeasures(userId, foodIds)).stream()
                .collect(Collectors.groupingBy(HouseholdMeasure::foodId));
    }

    @Override
    public List<HouseholdMeasure> listOwnMeasures(UserId userId) {
        return foodRepository.findOwnMeasures(userId);
    }

    @Override
    @Transactional
    public HouseholdMeasure add(UserId userId, UUID foodId, Measure measure) {
        Food food = foodRepository.findById(userId, foodId).orElseThrow(() -> new FoodNotFoundException(foodId));
        if (!food.acceptsMeasures()) {
            throw new InvalidInputException("Only a food measured in grams or milliliters has household measures");
        }
        List<HouseholdMeasure> existing = foodRepository.findMeasures(userId, List.of(foodId));
        if (HouseholdMeasure.named(existing.stream().filter(HouseholdMeasure::own).toList(), measure.name()).isPresent()) {
            throw new InvalidInputException(food.getName() + " already has a measure named " + measure.name());
        }
        HouseholdMeasure created = HouseholdMeasure.create(foodId, measure);
        foodRepository.saveMeasure(userId, created);
        return created;
    }

    @Override
    @Transactional
    public void remove(UserId userId, UUID foodId, UUID measureId) {
        if (!foodRepository.deleteMeasure(userId, foodId, measureId)) {
            throw new MeasureNotFoundException(measureId);
        }
    }
}
