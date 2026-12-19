package app.lyra.food.application.service;

import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSearchQuery;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Product;
import app.lyra.food.domain.SearchText;
import app.lyra.shared.domain.UserId;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

class InMemoryFoodRepository implements FoodRepository {

    private record Stored(UserId owner, Food food, Barcode barcode) {

        boolean isVisibleTo(UserId user) {
            return owner == null || owner.equals(user);
        }
    }

    private record StoredMeasure(UserId owner, HouseholdMeasure measure) {
    }

    private final List<Stored> foods = new ArrayList<>();
    private final List<StoredMeasure> measures = new ArrayList<>();

    @Override
    public void save(UserId owner, Food food) {
        if (food.getSource() != FoodSource.CUSTOM) {
            throw new IllegalArgumentException("Only custom foods are saved by a user");
        }
        foods.add(new Stored(owner, food, null));
    }

    void seedTaco(Food food) {
        foods.add(new Stored(null, food, null));
    }

    void seedCatalog(Food food) {
        foods.add(new Stored(null, food, null));
    }

    @Override
    public Optional<Food> findByBarcode(Barcode barcode) {
        return foods.stream().filter(stored -> barcode.equals(stored.barcode())).map(Stored::food).findFirst();
    }

    @Override
    public Optional<Food> findTaco(int number) {
        return foods.stream()
                .map(Stored::food)
                .filter(food -> food.getSource() == FoodSource.TACO && String.valueOf(number).equals(food.getReference()))
                .findFirst();
    }

    @Override
    public Optional<Food> findCatalog(String slug) {
        return foods.stream()
                .map(Stored::food)
                .filter(food -> food.getSource() == FoodSource.CATALOG && slug.equals(food.getReference()))
                .findFirst();
    }

    @Override
    public Food saveProduct(Barcode barcode, Product product) {
        Food food = product.food();
        if (food.getSource() != FoodSource.OPEN_FOOD_FACTS) {
            throw new IllegalArgumentException("Only products of the Open Food Facts are saved by barcode");
        }
        return findByBarcode(barcode).orElseGet(() -> {
            Food stored = new Food(food.getId(), food.getName(), food.getSource(), food.getReferenceAmount(),
                    food.getNutrients(), barcode.value());
            foods.add(new Stored(null, stored, barcode));
            saveProductMeasures(stored, product.measures());
            return stored;
        });
    }

    @Override
    public void saveProductMeasures(Food food, List<Measure> productMeasures) {
        for (Measure measure : productMeasures) {
            boolean missing = measures.stream().noneMatch(stored -> stored.owner() == null
                    && stored.measure().foodId().equals(food.getId()) && stored.measure().measure().hasName(measure.name()));
            if (missing) {
                seedMeasure(HouseholdMeasure.create(food.getId(), measure));
            }
        }
    }

    @Override
    public Optional<Food> findById(UserId user, UUID id) {
        return visibleTo(user).filter(food -> food.getId().equals(id)).findFirst();
    }

    @Override
    public List<Food> findAllById(UserId user, Collection<UUID> ids) {
        return visibleTo(user).filter(food -> ids.contains(food.getId())).toList();
    }

    @Override
    public List<Food> search(UserId user, FoodSearchQuery query, int limit) {
        return visibleTo(user)
                .filter(food -> query.terms().stream().allMatch(SearchText.normalize(food.getName())::contains))
                .sorted(Comparator.comparingInt((Food food) -> food.getSource() == FoodSource.CUSTOM ? 0 : 1)
                        .thenComparingInt(food -> food.getName().length()))
                .limit(limit)
                .toList();
    }

    @Override
    public List<Food> findCustom(UserId user) {
        return foods.stream()
                .filter(stored -> user.equals(stored.owner()))
                .map(Stored::food)
                .sorted(Comparator.comparing(Food::getName).thenComparing(Food::getId))
                .toList();
    }

    @Override
    public List<HouseholdMeasure> findMeasures(UserId user, Collection<UUID> foodIds) {
        return measures.stream()
                .filter(stored -> foodIds.contains(stored.measure().foodId()))
                .filter(stored -> stored.owner() == null || stored.owner().equals(user))
                .map(stored -> new HouseholdMeasure(stored.measure().id(), stored.measure().foodId(), stored.measure().measure(),
                        user.equals(stored.owner())))
                .sorted(Comparator.comparing((HouseholdMeasure measure) -> measure.measure().amount())
                        .thenComparing(measure -> measure.measure().name()))
                .toList();
    }

    @Override
    public List<HouseholdMeasure> findOwnMeasures(UserId owner) {
        return measures.stream()
                .filter(stored -> owner.equals(stored.owner()))
                .map(StoredMeasure::measure)
                .sorted(Comparator.comparing((HouseholdMeasure measure) -> measure.foodId())
                        .thenComparing(measure -> measure.measure().name()))
                .toList();
    }

    @Override
    public void saveMeasure(UserId owner, HouseholdMeasure measure) {
        measures.add(new StoredMeasure(owner, measure));
    }

    @Override
    public boolean deleteMeasure(UserId owner, UUID foodId, UUID measureId) {
        return measures.removeIf(stored -> owner.equals(stored.owner()) && stored.measure().foodId().equals(foodId)
                && stored.measure().id().equals(measureId));
    }

    void seedMeasure(HouseholdMeasure measure) {
        measures.add(new StoredMeasure(null, measure));
    }

    List<Food> all() {
        return foods.stream().map(Stored::food).toList();
    }

    private Stream<Food> visibleTo(UserId user) {
        return foods.stream().filter(stored -> stored.isVisibleTo(user)).map(Stored::food);
    }
}
