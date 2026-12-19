package app.lyra.food.application.port.out;

import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSearchQuery;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Product;
import app.lyra.shared.domain.UserId;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FoodRepository {

    void save(UserId owner, Food food);

    Optional<Food> findById(UserId user, UUID id);

    List<Food> findAllById(UserId user, Collection<UUID> ids);

    List<Food> search(UserId user, FoodSearchQuery query, int limit);

    List<Food> findCustom(UserId user);

    Optional<Food> findByBarcode(Barcode barcode);

    Optional<Food> findTaco(int number);

    Optional<Food> findCatalog(String slug);

    Food saveProduct(Barcode barcode, Product product);

    void saveProductMeasures(Food food, List<Measure> measures);

    List<HouseholdMeasure> findMeasures(UserId user, Collection<UUID> foodIds);

    List<HouseholdMeasure> findOwnMeasures(UserId owner);

    void saveMeasure(UserId owner, HouseholdMeasure measure);

    boolean deleteMeasure(UserId owner, UUID foodId, UUID measureId);
}
