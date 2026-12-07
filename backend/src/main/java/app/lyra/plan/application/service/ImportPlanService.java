package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.FindCatalogFoodUseCase;
import app.lyra.food.application.port.in.FindOrCreateCustomFoodUseCase;
import app.lyra.food.application.port.in.FindTacoFoodUseCase;
import app.lyra.food.application.port.in.LookupFoodByBarcodeUseCase;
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

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
class ImportPlanService implements ImportPlanUseCase {

    private final FindTacoFoodUseCase findTacoFood;
    private final FindCatalogFoodUseCase findCatalogFood;
    private final LookupFoodByBarcodeUseCase lookupFoodByBarcode;
    private final FindOrCreateCustomFoodUseCase findOrCreateCustomFood;
    private final CreatePlanUseCase createPlan;

    @Override
    @Transactional
    public DietPlan importPlan(UserId userId, PlanFile file) {
        Map<PlanFileFood, UUID> foodIds = new HashMap<>();
        for (PlanFileFood food : file.foods()) {
            foodIds.put(food, foodIdOf(userId, food));
        }
        List<PlannedMeal> meals = file.meals().stream()
                .map(meal -> new PlannedMeal(meal.name(), meal.time(),
                        meal.items().stream().map(item -> plannedItemOf(item, foodIds)).toList()))
                .toList();
        return createPlan.create(userId, file.name(), file.targets(), meals, null);
    }

    private UUID foodIdOf(UserId userId, PlanFileFood food) {
        return switch (food) {
            case PlanFileFood.Taco taco -> findTacoFood.findTaco(taco.number())
                    .orElseThrow(() -> new InvalidInputException("There is no TACO food with the number " + taco.number()))
                    .getId();
            case PlanFileFood.Product product -> productIdOf(userId, product);
            case PlanFileFood.Catalog item -> findCatalogFood.findCatalog(item.slug())
                    .orElseThrow(() -> new InvalidInputException("There is no catalog food with the slug " + item.slug()))
                    .getId();
            case PlanFileFood.Custom custom -> findOrCreateCustomFood
                    .findOrCreate(userId, custom.name(), custom.referenceAmount(), custom.nutrients())
                    .getId();
        };
    }

    private UUID productIdOf(UserId userId, PlanFileFood.Product product) {
        try {
            return lookupFoodByBarcode.lookup(userId, product.barcode()).getId();
        } catch (ProductNotFoundException notFound) {
            throw new InvalidInputException(notFound.getMessage());
        }
    }

    private static PlannedItem plannedItemOf(PlanFileItem item, Map<PlanFileFood, UUID> foodIds) {
        List<PlannedAlternative> alternatives = item.alternatives().stream()
                .map(alternative -> new PlannedAlternative(foodIds.get(alternative.food()), alternative.quantity()))
                .toList();
        return new PlannedItem(foodIds.get(item.food()), item.quantity(), alternatives);
    }
}
