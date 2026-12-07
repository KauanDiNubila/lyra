package app.lyra.food.application.service;

import app.lyra.food.application.port.in.FindTacoFoodUseCase;
import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.domain.Food;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
class FindTacoFoodService implements FindTacoFoodUseCase {

    private final FoodRepository foodRepository;

    @Override
    public Optional<Food> findTaco(int number) {
        return foodRepository.findTaco(number);
    }
}
