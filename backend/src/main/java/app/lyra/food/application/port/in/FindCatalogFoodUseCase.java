package app.lyra.food.application.port.in;

import app.lyra.food.domain.Food;

import java.util.Optional;

public interface FindCatalogFoodUseCase {

    Optional<Food> findCatalog(String slug);
}
