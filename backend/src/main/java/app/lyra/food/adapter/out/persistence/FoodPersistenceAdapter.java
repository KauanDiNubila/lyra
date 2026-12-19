package app.lyra.food.adapter.out.persistence;

import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSearchQuery;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Product;
import app.lyra.food.domain.Quantity;
import app.lyra.food.domain.SearchText;
import app.lyra.shared.domain.UserId;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

@Component
@RequiredArgsConstructor
class FoodPersistenceAdapter implements FoodRepository {

    private static final char LIKE_ESCAPE = '\\';
    private static final String PRODUCT_REFERENCE_PREFIX = "off:";
    private static final String PRODUCT_PAGE = "https://world.openfoodfacts.org/product/";
    private static final String TACO_REFERENCE_PREFIX = "taco:";
    private static final String CATALOG_REFERENCE_PREFIX = "catalog:";
    private static final int PRODUCT_LOCK_NAMESPACE = 7_403;

    private final EntityManager entityManager;

    @Override
    @Transactional
    public void save(UserId owner, Food food) {
        if (food.getSource() != FoodSource.CUSTOM) {
            throw new IllegalArgumentException("Only custom foods are saved by a user");
        }
        FoodJpaEntity entity = toEntity(food);
        entity.setUserId(owner.value());
        entityManager.persist(entity);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Food> findById(UserId user, UUID id) {
        return findAllById(user, List.of(id)).stream().findFirst();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Food> findAllById(UserId user, Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        return entityManager
                .createQuery("select f from FoodJpaEntity f where f.id in :ids and (f.userId is null or f.userId = :user)",
                        FoodJpaEntity.class)
                .setParameter("ids", ids)
                .setParameter("user", user.value())
                .getResultList().stream()
                .map(FoodPersistenceAdapter::toDomain)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Food> search(UserId user, FoodSearchQuery query, int limit) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<FoodJpaEntity> criteria = cb.createQuery(FoodJpaEntity.class);
        Root<FoodJpaEntity> food = criteria.from(FoodJpaEntity.class);

        Predicate visibleToTheUser = cb.or(cb.isNull(food.get("userId")), cb.equal(food.get("userId"), user.value()));
        Predicate stillAvailable = cb.isFalse(food.get("discontinued"));
        Predicate[] visibleAndMatching = Stream.concat(
                        Stream.of(visibleToTheUser, stillAvailable),
                        query.terms().stream().map(term -> cb.like(food.get("searchName"), containsPattern(term), LIKE_ESCAPE)))
                .toArray(Predicate[]::new);

        criteria.where(visibleAndMatching).orderBy(
                cb.asc(cb.selectCase().when(cb.equal(food.get("source"), FoodSource.CUSTOM), 0).otherwise(1)),
                cb.asc(cb.length(food.get("name"))));

        return entityManager.createQuery(criteria).setMaxResults(limit).getResultList().stream()
                .map(FoodPersistenceAdapter::toDomain)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Food> findCustom(UserId user) {
        return entityManager
                .createQuery("select f from FoodJpaEntity f where f.userId = :user order by f.name, f.id", FoodJpaEntity.class)
                .setParameter("user", user.value())
                .getResultList().stream()
                .map(FoodPersistenceAdapter::toDomain)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Food> findByBarcode(Barcode barcode) {
        return entityManager
                .createQuery("select f from FoodJpaEntity f where f.source = :source and f.sourceReference = :reference",
                        FoodJpaEntity.class)
                .setParameter("source", FoodSource.OPEN_FOOD_FACTS)
                .setParameter("reference", PRODUCT_REFERENCE_PREFIX + barcode.value())
                .getResultStream()
                .findFirst()
                .map(FoodPersistenceAdapter::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Food> findTaco(int number) {
        return entityManager
                .createQuery("select f from FoodJpaEntity f where f.source = :source and f.sourceReference = :reference",
                        FoodJpaEntity.class)
                .setParameter("source", FoodSource.TACO)
                .setParameter("reference", TACO_REFERENCE_PREFIX + number)
                .getResultStream()
                .findFirst()
                .map(FoodPersistenceAdapter::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Food> findCatalog(String slug) {
        return entityManager
                .createQuery("select f from FoodJpaEntity f where f.source = :source and f.sourceReference = :reference",
                        FoodJpaEntity.class)
                .setParameter("source", FoodSource.CATALOG)
                .setParameter("reference", CATALOG_REFERENCE_PREFIX + slug)
                .getResultStream()
                .findFirst()
                .map(FoodPersistenceAdapter::toDomain);
    }

    @Override
    @Transactional
    public Food saveProduct(Barcode barcode, Product product) {
        if (product.food().getSource() != FoodSource.OPEN_FOOD_FACTS) {
            throw new IllegalArgumentException("Only products of the Open Food Facts are saved by barcode");
        }
        lockProduct(barcode);
        return findByBarcode(barcode).orElseGet(() -> {
            FoodJpaEntity entity = toEntity(product.food());
            entity.setSourceReference(PRODUCT_REFERENCE_PREFIX + barcode.value());
            entityManager.persist(entity);
            Food saved = toDomain(entity);
            saveProductMeasures(saved, product.measures());
            return saved;
        });
    }

    @Override
    @Transactional
    public void saveProductMeasures(Food food, List<Measure> measures) {
        for (Measure measure : measures) {
            boolean missing = entityManager
                    .createQuery("select m.id from HouseholdMeasureJpaEntity m where m.foodId = :food and m.userId is null and lower(m.name) = :name",
                            UUID.class)
                    .setParameter("food", food.getId())
                    .setParameter("name", measure.name().toLowerCase(Locale.ROOT))
                    .getResultList().isEmpty();
            if (missing) {
                HouseholdMeasureJpaEntity entity = measureEntity(UUID.randomUUID(), food.getId(), null, measure);
                entity.setSourceUrl(PRODUCT_PAGE + food.getReference());
                entity.setCheckedOn(LocalDate.now());
                entityManager.persist(entity);
            }
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<HouseholdMeasure> findMeasures(UserId user, Collection<UUID> foodIds) {
        if (foodIds.isEmpty()) {
            return List.of();
        }
        return entityManager
                .createQuery("""
                        select m from HouseholdMeasureJpaEntity m
                        where m.foodId in :foods and (m.userId is null or m.userId = :user)
                        order by m.amount, m.name
                        """, HouseholdMeasureJpaEntity.class)
                .setParameter("foods", foodIds)
                .setParameter("user", user.value())
                .getResultList().stream()
                .map(entity -> toDomain(entity, user))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<HouseholdMeasure> findOwnMeasures(UserId owner) {
        return entityManager
                .createQuery("select m from HouseholdMeasureJpaEntity m where m.userId = :user order by m.foodId, m.name",
                        HouseholdMeasureJpaEntity.class)
                .setParameter("user", owner.value())
                .getResultList().stream()
                .map(entity -> toDomain(entity, owner))
                .toList();
    }

    @Override
    @Transactional
    public void saveMeasure(UserId owner, HouseholdMeasure measure) {
        HouseholdMeasureJpaEntity entity = measureEntity(measure.id(), measure.foodId(), owner.value(), measure.measure());
        entityManager.persist(entity);
    }

    @Override
    @Transactional
    public boolean deleteMeasure(UserId owner, UUID foodId, UUID measureId) {
        return entityManager
                .createQuery("delete from HouseholdMeasureJpaEntity m where m.id = :id and m.foodId = :food and m.userId = :owner")
                .setParameter("id", measureId)
                .setParameter("food", foodId)
                .setParameter("owner", owner.value())
                .executeUpdate() == 1;
    }

    private static HouseholdMeasureJpaEntity measureEntity(UUID id, UUID foodId, UUID userId, Measure measure) {
        HouseholdMeasureJpaEntity entity = new HouseholdMeasureJpaEntity();
        entity.setId(id);
        entity.setFoodId(foodId);
        entity.setUserId(userId);
        entity.setName(measure.name());
        entity.setPluralName(measure.pluralName());
        entity.setAmount(measure.amount());
        return entity;
    }

    private void lockProduct(Barcode barcode) {
        entityManager.createNativeQuery("select count(*) from (select pg_advisory_xact_lock(:barcode, :namespace)) as locked")
                .setParameter("barcode", barcode.value().hashCode())
                .setParameter("namespace", PRODUCT_LOCK_NAMESPACE)
                .getSingleResult();
    }

    private static String containsPattern(String term) {
        String literal = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + literal + "%";
    }

    private static FoodJpaEntity toEntity(Food food) {
        FoodJpaEntity entity = new FoodJpaEntity();
        entity.setId(food.getId());
        entity.setName(food.getName());
        entity.setSearchName(SearchText.normalize(food.getName()));
        entity.setSource(food.getSource());
        entity.setReferenceAmount(food.getReferenceAmount().amount());
        entity.setReferenceUnit(food.getReferenceAmount().unit());
        Nutrients nutrients = food.getNutrients();
        entity.setKcal(nutrients.kcal());
        entity.setProtein(nutrients.protein());
        entity.setCarbohydrate(nutrients.carbohydrate());
        entity.setFat(nutrients.fat());
        entity.setFiber(nutrients.fiber());
        entity.setSodium(nutrients.sodium());
        return entity;
    }

    private static Food toDomain(FoodJpaEntity entity) {
        return new Food(
                entity.getId(),
                entity.getName(),
                entity.getSource(),
                new Quantity(entity.getReferenceAmount(), entity.getReferenceUnit()),
                new Nutrients(entity.getKcal(), entity.getProtein(), entity.getCarbohydrate(), entity.getFat(),
                        entity.getFiber(), entity.getSodium()),
                referenceOf(entity));
    }

    private static HouseholdMeasure toDomain(HouseholdMeasureJpaEntity entity, UserId user) {
        return new HouseholdMeasure(entity.getId(), entity.getFoodId(),
                new Measure(entity.getName(), entity.getPluralName(), entity.getAmount()),
                user.value().equals(entity.getUserId()));
    }

    private static String referenceOf(FoodJpaEntity entity) {
        return switch (entity.getSource()) {
            case TACO -> withoutPrefix(entity.getSourceReference(), TACO_REFERENCE_PREFIX);
            case OPEN_FOOD_FACTS -> withoutPrefix(entity.getSourceReference(), PRODUCT_REFERENCE_PREFIX);
            case CATALOG -> withoutPrefix(entity.getSourceReference(), CATALOG_REFERENCE_PREFIX);
            case CUSTOM -> null;
        };
    }

    private static String withoutPrefix(String sourceReference, String prefix) {
        if (sourceReference == null || !sourceReference.startsWith(prefix)) {
            throw new IllegalStateException("Expected a source reference starting with " + prefix + " but got " + sourceReference);
        }
        return sourceReference.substring(prefix.length());
    }
}
