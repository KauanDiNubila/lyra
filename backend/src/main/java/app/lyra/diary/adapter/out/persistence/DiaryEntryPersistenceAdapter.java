package app.lyra.diary.adapter.out.persistence;

import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.Macros;
import app.lyra.diary.domain.Planned;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.UserId;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

@Component
@RequiredArgsConstructor
class DiaryEntryPersistenceAdapter implements DiaryEntryRepository {

    private static final int DAY_LOCK_NAMESPACE = 7_402;

    private final EntityManager entityManager;

    @Override
    @Transactional
    public void lockDay(UserId user, LocalDate date) {
        entityManager.createNativeQuery("select count(*) from (select pg_advisory_xact_lock(:userAndDay, :namespace)) as locked")
                .setParameter("namespace", DAY_LOCK_NAMESPACE)
                .setParameter("userAndDay", Objects.hash(user.value(), date.toEpochDay()))
                .getSingleResult();
    }

    @Override
    @Transactional
    public void save(UserId owner, DiaryEntry entry) {
        DiaryEntryJpaEntity existing = entityManager.find(DiaryEntryJpaEntity.class, entry.getId());
        if (existing != null && !existing.getUserId().equals(owner.value())) {
            throw new IllegalStateException("The entry belongs to another user");
        }
        entityManager.merge(toEntity(owner, entry));
    }

    @Override
    @Transactional
    public void addAll(UserId owner, List<DiaryEntry> entries) {
        entries.forEach(entry -> entityManager.persist(toEntity(owner, entry)));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<DiaryEntry> findById(UserId user, UUID id) {
        return entityManager
                .createQuery("select e from DiaryEntryJpaEntity e where e.id = :id and e.userId = :user", DiaryEntryJpaEntity.class)
                .setParameter("id", id)
                .setParameter("user", user.value())
                .getResultStream()
                .findFirst()
                .map(DiaryEntryPersistenceAdapter::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DiaryEntry> findByDate(UserId user, LocalDate date) {
        return entityManager
                .createQuery("select e from DiaryEntryJpaEntity e where e.userId = :user and e.entryDate = :date order by e.entryOrder",
                        DiaryEntryJpaEntity.class)
                .setParameter("user", user.value())
                .setParameter("date", date)
                .getResultList().stream()
                .map(DiaryEntryPersistenceAdapter::toDomain)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DiaryEntry> findBetween(UserId user, LocalDate from, LocalDate to) {
        return entityManager
                .createQuery("select e from DiaryEntryJpaEntity e where e.userId = :user and e.entryDate between :from and :to"
                        + " order by e.entryDate, e.entryOrder", DiaryEntryJpaEntity.class)
                .setParameter("user", user.value())
                .setParameter("from", from)
                .setParameter("to", to)
                .getResultList().stream()
                .map(DiaryEntryPersistenceAdapter::toDomain)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DiaryEntry> findAll(UserId user) {
        return entityManager
                .createQuery("select e from DiaryEntryJpaEntity e where e.userId = :user order by e.entryDate, e.entryOrder",
                        DiaryEntryJpaEntity.class)
                .setParameter("user", user.value())
                .getResultList().stream()
                .map(DiaryEntryPersistenceAdapter::toDomain)
                .toList();
    }

    @Override
    @Transactional
    public int markMealEaten(UserId user, LocalDate date, String mealName, boolean eaten) {
        return entityManager
                .createQuery("update DiaryEntryJpaEntity e set e.eaten = :eaten"
                        + " where e.userId = :user and e.entryDate = :date and e.mealName = :mealName")
                .setParameter("eaten", eaten)
                .setParameter("user", user.value())
                .setParameter("date", date)
                .setParameter("mealName", mealName)
                .executeUpdate();
    }

    @Override
    @Transactional
    public void deleteById(UserId user, UUID id) {
        entityManager.createQuery("delete from DiaryEntryJpaEntity e where e.id = :id and e.userId = :user")
                .setParameter("id", id)
                .setParameter("user", user.value())
                .executeUpdate();
    }

    private static DiaryEntryJpaEntity toEntity(UserId owner, DiaryEntry entry) {
        DiaryEntryJpaEntity entity = new DiaryEntryJpaEntity();
        entity.setId(entry.getId());
        entity.setUserId(owner.value());
        entity.setEntryDate(entry.getDate());
        entity.setMealName(entry.getMealName());
        entity.setFoodId(entry.getFoodId());
        entity.setFoodName(entry.getFoodName());
        entity.setReferenceAmount(entry.getFoodReference().amount());
        entity.setReferenceUnit(entry.getFoodReference().unit());
        Nutrients nutrients = entry.getNutrients();
        entity.setKcal(nutrients.kcal());
        entity.setProtein(nutrients.protein());
        entity.setCarbohydrate(nutrients.carbohydrate());
        entity.setFat(nutrients.fat());
        entity.setFiber(nutrients.fiber());
        entity.setSodium(nutrients.sodium());
        entity.setQuantityAmount(entry.getQuantity().amount());
        entity.setQuantityUnit(entry.getQuantity().unit());
        if (entry.getMeasure() != null) {
            entity.setMeasureName(entry.getMeasure().name());
            entity.setMeasurePluralName(entry.getMeasure().pluralName());
            entity.setMeasureAmount(entry.getMeasure().amount());
        }
        entry.getPlanned().ifPresent(planned -> setPlanned(entity, planned));
        entity.setEaten(entry.isEaten());
        return entity;
    }

    private static void setPlanned(DiaryEntryJpaEntity entity, Planned planned) {
        entity.setPlannedFoodId(planned.foodId());
        entity.setPlannedFoodName(planned.foodName());
        entity.setPlannedQuantityAmount(planned.quantity().amount());
        entity.setPlannedQuantityUnit(planned.quantity().unit());
        if (planned.measure() != null) {
            entity.setPlannedMeasureName(planned.measure().name());
            entity.setPlannedMeasurePluralName(planned.measure().pluralName());
            entity.setPlannedMeasureAmount(planned.measure().amount());
        }
        entity.setPlannedKcal(planned.macros().kcal());
        entity.setPlannedProtein(planned.macros().protein());
        entity.setPlannedCarbohydrate(planned.macros().carbohydrate());
        entity.setPlannedFat(planned.macros().fat());
        entity.setPlannedSlot(planned.slot());
    }

    private static DiaryEntry toDomain(DiaryEntryJpaEntity entity) {
        return new DiaryEntry(
                entity.getId(),
                entity.getEntryDate(),
                entity.getMealName(),
                entity.getFoodId(),
                entity.getFoodName(),
                new Quantity(entity.getReferenceAmount(), entity.getReferenceUnit()),
                new Nutrients(entity.getKcal(), entity.getProtein(), entity.getCarbohydrate(), entity.getFat(),
                        entity.getFiber(), entity.getSodium()),
                new Quantity(entity.getQuantityAmount(), entity.getQuantityUnit()),
                measureOf(entity.getMeasureName(), entity.getMeasurePluralName(), entity.getMeasureAmount()),
                toPlanned(entity),
                entity.isEaten());
    }

    private static Planned toPlanned(DiaryEntryJpaEntity entity) {
        if (entity.getPlannedSlot() == null) {
            return null;
        }
        return new Planned(
                entity.getPlannedFoodId(),
                entity.getPlannedFoodName(),
                new Quantity(entity.getPlannedQuantityAmount(), entity.getPlannedQuantityUnit()),
                measureOf(entity.getPlannedMeasureName(), entity.getPlannedMeasurePluralName(), entity.getPlannedMeasureAmount()),
                new Macros(entity.getPlannedKcal(), entity.getPlannedProtein(), entity.getPlannedCarbohydrate(),
                        entity.getPlannedFat()),
                entity.getPlannedSlot());
    }

    private static Measure measureOf(String name, String pluralName, BigDecimal amount) {
        return name == null ? null : new Measure(name, pluralName, amount);
    }
}
