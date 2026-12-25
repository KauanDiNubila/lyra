package app.lyra.food.application.service;

import app.lyra.food.application.port.in.CreateCustomFoodUseCase;
import app.lyra.food.application.port.in.FindOrCreateCustomFoodsUseCase;
import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
class CustomFoodService implements CreateCustomFoodUseCase, FindOrCreateCustomFoodsUseCase {

    private final FoodRepository foodRepository;

    @Override
    public Food create(UserId userId, String name, Quantity referenceAmount, Nutrients nutrients) {
        Food food = Food.custom(name, referenceAmount, nutrients);
        foodRepository.save(userId, food);
        return food;
    }

    @Override
    @Transactional
    public Map<Food, Food> findOrCreate(UserId userId, Collection<Food> candidates) {
        List<Food> known = new ArrayList<>(foodRepository.findCustom(userId));
        Map<Food, Food> storedByCandidate = new HashMap<>();
        for (Food candidate : candidates) {
            Optional<Food> stored = known.stream().filter(candidate::hasSameDataAs).findFirst();
            if (stored.isEmpty()) {
                foodRepository.save(userId, candidate);
                known.add(candidate);
            }
            storedByCandidate.put(candidate, stored.orElse(candidate));
        }
        return storedByCandidate;
    }
}
