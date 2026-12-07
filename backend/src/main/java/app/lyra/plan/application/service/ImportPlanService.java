package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.CreateCustomFoodUseCase;
import app.lyra.food.application.port.in.FindTacoFoodUseCase;
import app.lyra.food.application.port.in.ListCustomFoodsUseCase;
import app.lyra.food.application.port.in.LookupFoodByBarcodeUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.ProductNotFoundException;
import app.lyra.plan.application.port.in.CreatePlanUseCase;
import app.lyra.plan.application.port.in.ImportPlanUseCase;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanFile;
import app.lyra.plan.domain.PlanFileFood;
import app.lyra.plan.domain.PlanFileItem;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
class ImportPlanService implements ImportPlanUseCase {

    private final FindTacoFoodUseCase findTacoFood;
    private final LookupFoodByBarcodeUseCase lookupFoodByBarcode;
    private final ListCustomFoodsUseCase listCustomFoods;
    private final CreateCustomFoodUseCase createCustomFood;
    private final CreatePlanUseCase createPlan;

    @Override
    @Transactional
    public DietPlan importPlan(UserId userId, PlanFile file) {
        List<Food> customFoods = new ArrayList<>(listCustomFoods.listCustomFoods(userId));
        Map<PlanFileFood, UUID> foodIds = new HashMap<>();
        for (PlanFileFood food : file.foods()) {
            foodIds.put(food, foodIdOf(userId, food, customFoods));
        }
        List<PlannedMeal> meals = file.meals().stream()
                .map(meal -> new PlannedMeal(meal.name(), meal.time(),
                        meal.items().stream().map(item -> plannedItemOf(item, foodIds)).toList()))
                .toList();
        return createPlan.create(userId, file.name(), file.targets(), meals);
    }

    private UUID foodIdOf(UserId userId, PlanFileFood food, List<Food> customFoods) {
        if (food.isTaco()) {
            return findTacoFood.findTaco(food.taco())
                    .orElseThrow(() -> new InvalidInputException("There is no TACO food with the number " + food.taco()))
                    .getId();
        }
        if (food.isProduct()) {
            try {
                return lookupFoodByBarcode.lookup(userId, food.barcode()).getId();
            } catch (ProductNotFoundException notFound) {
                throw new InvalidInputException(notFound.getMessage());
            }
        }
        return customFoods.stream()
                .filter(existing -> sameCustomFood(existing, food))
                .findFirst()
                .orElseGet(() -> {
                    Food created = createCustomFood.create(userId, food.name(), food.referenceAmount(), food.nutrients());
                    customFoods.add(created);
                    return created;
                })
                .getId();
    }

    private static PlannedItem plannedItemOf(PlanFileItem item, Map<PlanFileFood, UUID> foodIds) {
        List<PlannedAlternative> alternatives = item.alternatives().stream()
                .map(alternative -> new PlannedAlternative(foodIds.get(alternative.food()), alternative.quantity()))
                .toList();
        return new PlannedItem(foodIds.get(item.food()), item.quantity(), alternatives);
    }

    private static boolean sameCustomFood(Food existing, PlanFileFood food) {
        Nutrients mine = existing.getNutrients();
        Nutrients theirs = food.nutrients();
        return existing.getName().equals(food.name().trim())
                && existing.getReferenceAmount().unit() == food.referenceAmount().unit()
                && sameValue(existing.getReferenceAmount().amount(), food.referenceAmount().amount())
                && sameValue(mine.kcal(), theirs.kcal())
                && sameValue(mine.protein(), theirs.protein())
                && sameValue(mine.carbohydrate(), theirs.carbohydrate())
                && sameValue(mine.fat(), theirs.fat())
                && sameValue(mine.fiber(), theirs.fiber())
                && sameValue(mine.sodium(), theirs.sodium());
    }

    private static boolean sameValue(BigDecimal mine, BigDecimal theirs) {
        return mine == null ? theirs == null : theirs != null && mine.compareTo(theirs) == 0;
    }
}
