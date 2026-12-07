package app.lyra.food.application.service;

import app.lyra.food.application.port.in.FindCatalogFoodUseCase;
import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.domain.Food;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
class FindCatalogFoodService implements FindCatalogFoodUseCase {

    private final FoodRepository foodRepository;

    @Override
    public Optional<Food> findCatalog(String slug) {
        return foodRepository.findCatalog(slug);
    }
}
