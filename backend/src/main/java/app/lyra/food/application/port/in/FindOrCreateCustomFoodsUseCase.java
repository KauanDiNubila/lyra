package app.lyra.food.application.port.in;

import app.lyra.food.domain.Food;
import app.lyra.shared.domain.UserId;

import java.util.Collection;
import java.util.Map;

public interface FindOrCreateCustomFoodsUseCase {

    Map<Food, Food> findOrCreate(UserId userId, Collection<Food> candidates);
}
