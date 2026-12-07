package app.lyra.food.application.port.in;

import app.lyra.food.domain.Food;

import java.util.Optional;

public interface FindTacoFoodUseCase {

    Optional<Food> findTaco(int number);
}
