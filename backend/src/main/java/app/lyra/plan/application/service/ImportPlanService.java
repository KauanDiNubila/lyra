package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.FindCatalogFoodUseCase;
import app.lyra.food.application.port.in.FindTacoFoodUseCase;
import app.lyra.food.application.port.in.LookupFoodByBarcodeUseCase;
import app.lyra.food.domain.ProductNotFoundException;
import app.lyra.plan.application.port.in.ImportPlanUseCase;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.ImportAlreadyRunningException;
import app.lyra.plan.domain.PlanFile;
import app.lyra.plan.domain.PlanFileFood;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
class ImportPlanService implements ImportPlanUseCase {

    private final FindTacoFoodUseCase findTacoFood;
    private final FindCatalogFoodUseCase findCatalogFood;
    private final LookupFoodByBarcodeUseCase lookupFoodByBarcode;
    private final ImportedPlanCreator importedPlanCreator;
    private final Set<UserId> usersImporting = ConcurrentHashMap.newKeySet();

    @Override
    public DietPlan importPlan(UserId userId, PlanFile file) {
        if (!usersImporting.add(userId)) {
            throw new ImportAlreadyRunningException();
        }
        try {
            return importedPlanCreator.create(userId, file, sharedFoodIds(userId, file));
        } finally {
            usersImporting.remove(userId);
        }
    }

    private Map<PlanFileFood, UUID> sharedFoodIds(UserId userId, PlanFile file) {
        Map<PlanFileFood, UUID> foodIds = new HashMap<>();
        for (PlanFileFood food : file.foods()) {
            switch (food) {
                case PlanFileFood.Taco taco -> foodIds.put(taco, tacoIdOf(taco));
                case PlanFileFood.Catalog item -> foodIds.put(item, catalogIdOf(item));
                case PlanFileFood.Product product -> foodIds.put(product, productIdOf(userId, product));
                case PlanFileFood.Custom custom -> {
                }
            }
        }
        return foodIds;
    }

    private UUID tacoIdOf(PlanFileFood.Taco taco) {
        return findTacoFood.findTaco(taco.number())
                .orElseThrow(() -> new InvalidInputException("There is no TACO food with the number " + taco.number()))
                .getId();
    }

    private UUID catalogIdOf(PlanFileFood.Catalog item) {
        return findCatalogFood.findCatalog(item.slug())
                .orElseThrow(() -> new InvalidInputException("There is no catalog food with the slug " + item.slug()))
                .getId();
    }

    private UUID productIdOf(UserId userId, PlanFileFood.Product product) {
        try {
            return lookupFoodByBarcode.lookup(userId, product.barcode()).getId();
        } catch (ProductNotFoundException notFound) {
            throw new InvalidInputException(notFound.getMessage());
        }
    }
}
