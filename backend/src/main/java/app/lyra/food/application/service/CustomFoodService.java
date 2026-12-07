package app.lyra.food.application.service;

import app.lyra.food.application.port.in.CreateCustomFoodUseCase;
import app.lyra.food.application.port.in.FindOrCreateCustomFoodUseCase;
import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class CustomFoodService implements CreateCustomFoodUseCase, FindOrCreateCustomFoodUseCase {

    private final FoodRepository foodRepository;

    @Override
    public Food create(UserId userId, String name, Quantity referenceAmount, Nutrients nutrients) {
        Food food = Food.custom(name, referenceAmount, nutrients);
        foodRepository.save(userId, food);
        return food;
    }

    @Override
    public Food findOrCreate(UserId userId, String name, Quantity referenceAmount, Nutrients nutrients) {
        Food candidate = Food.custom(name, referenceAmount, nutrients);
        return foodRepository.findCustom(userId).stream()
                .filter(candidate::hasSameDataAs)
                .findFirst()
                .orElseGet(() -> {
                    foodRepository.save(userId, candidate);
                    return candidate;
                });
    }
}
