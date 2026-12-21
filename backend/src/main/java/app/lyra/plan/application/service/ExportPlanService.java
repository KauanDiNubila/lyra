package app.lyra.plan.application.service;

import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.plan.application.port.in.ExportPlanUseCase;
import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanFile;
import app.lyra.plan.domain.PlanFileAlternative;
import app.lyra.plan.domain.PlanFileFood;
import app.lyra.plan.domain.PlanFileItem;
import app.lyra.plan.domain.PlanFileMeal;
import app.lyra.plan.domain.PlanNotFoundException;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
class ExportPlanService implements ExportPlanUseCase {

    private final PlanRepository planRepository;
    private final FindFoodsByIdsUseCase findFoods;

    @Override
    public PlanFile export(UserId userId, UUID id) {
        DietPlan plan = planRepository.findById(userId, id).orElseThrow(() -> new PlanNotFoundException(id));
        Map<UUID, Food> foods = findFoods.findByIds(userId, plan.foodIds());
        List<PlanFileMeal> meals = plan.getMeals().stream()
                .map(meal -> new PlanFileMeal(meal.name(), meal.time(),
                        meal.items().stream().map(item -> fileItemOf(item, foods)).toList(), meal.notes()))
                .toList();
        return new PlanFile(plan.getName(), plan.getTargets(), meals);
    }

    private static PlanFileItem fileItemOf(PlannedItem item, Map<UUID, Food> foods) {
        List<PlanFileAlternative> alternatives = item.alternatives().stream()
                .map(alternative -> new PlanFileAlternative(fileFoodOf(foods.get(alternative.foodId())), alternative.quantity(),
                        alternative.measure()))
                .toList();
        return new PlanFileItem(fileFoodOf(foods.get(item.foodId())), item.quantity(), item.measure(), alternatives);
    }

    private static PlanFileFood fileFoodOf(Food food) {
        return switch (food.getSource()) {
            case TACO -> new PlanFileFood.Taco(food.tacoNumber(), food.getName());
            case OPEN_FOOD_FACTS -> new PlanFileFood.Product(food.getReference(), food.getName());
            case CATALOG -> new PlanFileFood.Catalog(food.getReference(), food.getName());
            case CUSTOM -> new PlanFileFood.Custom(food.getName(), food.getReferenceAmount(), food.getNutrients());
        };
    }
}
