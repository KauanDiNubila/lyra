package app.lyra.plan.adapter.out.persistence;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.application.port.out.PlanRepository;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanPeriod;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.IntStream;

@Repository
@RequiredArgsConstructor
class PlanPersistenceAdapter implements PlanRepository {

    private static final int PLAN_CHANGES_LOCK_NAMESPACE = 7_401;

    private final EntityManager entityManager;

    @Override
    @Transactional
    public void lockPlanChanges(UserId user) {
        entityManager.createNativeQuery("select count(*) from (select pg_advisory_xact_lock(:user, :namespace)) as locked")
                .setParameter("user", user.value().hashCode())
                .setParameter("namespace", PLAN_CHANGES_LOCK_NAMESPACE)
                .getSingleResult();
    }

    @Override
    @Transactional
    public void save(UserId owner, DietPlan plan) {
        DietPlanJpaEntity existing = entityManager.find(DietPlanJpaEntity.class, plan.getId());
        if (existing != null && !existing.getUserId().equals(owner.value())) {
            throw new IllegalStateException("The plan belongs to another user");
        }
        entityManager.merge(toEntity(owner, plan));
        entityManager.flush();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<DietPlan> findById(UserId user, UUID id) {
        return entityManager
                .createQuery("select p from DietPlanJpaEntity p where p.id = :id and p.userId = :user", DietPlanJpaEntity.class)
                .setParameter("id", id)
                .setParameter("user", user.value())
                .getResultStream()
                .findFirst()
                .map(PlanPersistenceAdapter::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DietPlan> findAll(UserId user) {
        return entityManager
                .createQuery("select p from DietPlanJpaEntity p where p.userId = :user order by p.planOrder", DietPlanJpaEntity.class)
                .setParameter("user", user.value())
                .getResultList().stream()
                .map(PlanPersistenceAdapter::toDomain)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<DietPlan> findActive(UserId user) {
        return entityManager
                .createQuery("select p from DietPlanJpaEntity p where p.userId = :user and p.active = true", DietPlanJpaEntity.class)
                .setParameter("user", user.value())
                .getResultStream()
                .findFirst()
                .map(PlanPersistenceAdapter::toDomain);
    }

    @Override
    @Transactional
    public boolean delete(UserId user, UUID id) {
        int deleted = entityManager
                .createQuery("delete from DietPlanJpaEntity p where p.id = :id and p.userId = :user")
                .setParameter("id", id)
                .setParameter("user", user.value())
                .executeUpdate();
        return deleted > 0;
    }

    private static DietPlanJpaEntity toEntity(UserId owner, DietPlan plan) {
        DietPlanJpaEntity entity = new DietPlanJpaEntity();
        entity.setId(plan.getId());
        entity.setUserId(owner.value());
        entity.setName(plan.getName());
        entity.setActive(plan.isActive());
        entity.setTargetKcal(plan.getTargets().kcal());
        entity.setTargetProtein(plan.getTargets().protein());
        entity.setTargetCarbohydrate(plan.getTargets().carbohydrate());
        entity.setTargetFat(plan.getTargets().fat());
        if (plan.getPeriod() != null) {
            entity.setStartsOn(plan.getPeriod().startsOn());
            entity.setEndsOn(plan.getPeriod().endsOn());
        }
        List<PlannedMeal> meals = plan.getMeals();
        entity.setMeals(IntStream.range(0, meals.size())
                .mapToObj(index -> toEntity(plan.getId(), meals.get(index), index)).toList());
        return entity;
    }

    private static PlannedMealJpaEntity toEntity(UUID planId, PlannedMeal meal, int order) {
        PlannedMealJpaEntity entity = new PlannedMealJpaEntity();
        entity.setId(childId(planId, order));
        entity.setMealOrder(order);
        entity.setName(meal.name());
        entity.setMealTime(meal.time());
        entity.setNotes(meal.notes());
        List<PlannedItem> items = meal.items();
        entity.setItems(IntStream.range(0, items.size())
                .mapToObj(index -> toEntity(entity.getId(), items.get(index), index)).toList());
        return entity;
    }

    private static PlannedItemJpaEntity toEntity(UUID mealId, PlannedItem item, int order) {
        PlannedItemJpaEntity entity = new PlannedItemJpaEntity();
        entity.setId(childId(mealId, order));
        entity.setItemOrder(order);
        entity.setFoodId(item.foodId());
        entity.setQuantityAmount(item.quantity().amount());
        entity.setQuantityUnit(item.quantity().unit());
        if (item.measure() != null) {
            entity.setMeasureName(item.measure().name());
            entity.setMeasurePluralName(item.measure().pluralName());
            entity.setMeasureAmount(item.measure().amount());
        }
        List<PlannedAlternative> alternatives = item.alternatives();
        entity.setAlternatives(IntStream.range(0, alternatives.size())
                .mapToObj(index -> toEntity(entity.getId(), alternatives.get(index), index)).toList());
        return entity;
    }

    private static PlannedAlternativeJpaEntity toEntity(UUID itemId, PlannedAlternative alternative, int order) {
        PlannedAlternativeJpaEntity entity = new PlannedAlternativeJpaEntity();
        entity.setId(childId(itemId, order));
        entity.setAlternativeOrder(order);
        entity.setFoodId(alternative.foodId());
        entity.setQuantityAmount(alternative.quantity().amount());
        entity.setQuantityUnit(alternative.quantity().unit());
        if (alternative.measure() != null) {
            entity.setMeasureName(alternative.measure().name());
            entity.setMeasurePluralName(alternative.measure().pluralName());
            entity.setMeasureAmount(alternative.measure().amount());
        }
        return entity;
    }

    private static UUID childId(UUID parentId, int order) {
        return UUID.nameUUIDFromBytes((parentId + ":" + order).getBytes(StandardCharsets.UTF_8));
    }

    private static DietPlan toDomain(DietPlanJpaEntity entity) {
        return new DietPlan(
                entity.getId(),
                entity.getName(),
                new DailyTargets(entity.getTargetKcal(), entity.getTargetProtein(), entity.getTargetCarbohydrate(),
                        entity.getTargetFat()),
                entity.getMeals().stream().map(PlanPersistenceAdapter::toDomain).toList(),
                entity.isActive(),
                entity.getStartsOn() == null ? null : new PlanPeriod(entity.getStartsOn(), entity.getEndsOn()));
    }

    private static PlannedMeal toDomain(PlannedMealJpaEntity entity) {
        return new PlannedMeal(
                entity.getName(),
                entity.getMealTime(),
                entity.getItems().stream().map(PlanPersistenceAdapter::toDomain).toList(),
                entity.getNotes());
    }

    private static PlannedItem toDomain(PlannedItemJpaEntity entity) {
        return new PlannedItem(
                entity.getFoodId(),
                new Quantity(entity.getQuantityAmount(), entity.getQuantityUnit()),
                measureOf(entity.getMeasureName(), entity.getMeasurePluralName(), entity.getMeasureAmount()),
                entity.getAlternatives().stream().map(PlanPersistenceAdapter::toDomain).toList());
    }

    private static PlannedAlternative toDomain(PlannedAlternativeJpaEntity entity) {
        return new PlannedAlternative(entity.getFoodId(), new Quantity(entity.getQuantityAmount(), entity.getQuantityUnit()),
                measureOf(entity.getMeasureName(), entity.getMeasurePluralName(), entity.getMeasureAmount()));
    }

    private static Measure measureOf(String name, String pluralName, BigDecimal amount) {
        return name == null ? null : new Measure(name, pluralName, amount);
    }
}
