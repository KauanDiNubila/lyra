package app.lyra.food.application.service;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodNotFoundException;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasureNotFoundException;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class HouseholdMeasureServiceTest {

    private static final UserId USER = UserId.random();
    private static final Nutrients NUTRIENTS = new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null);
    private static final Food BREAD = new Food(UUID.randomUUID(), "Pão de forma", FoodSource.TACO,
            new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM), NUTRIENTS, "52");
    private static final Food WRAP = new Food(UUID.randomUUID(), "Rap10", FoodSource.TACO,
            new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION), NUTRIENTS, "9999");
    private static final Measure SLICE = new Measure("fatia", "fatias", new BigDecimal("25"));

    private final InMemoryFoodRepository repository = new InMemoryFoodRepository();
    private final HouseholdMeasureService service = new HouseholdMeasureService(repository);

    HouseholdMeasureServiceTest() {
        repository.seedTaco(BREAD);
        repository.seedTaco(WRAP);
    }

    @Test
    void addsAMeasureOfTheUserToAFood() {
        HouseholdMeasure added = service.add(USER, BREAD.getId(), SLICE);

        assertThat(added.own()).isTrue();
        assertThat(service.findMeasures(USER, List.of(BREAD.getId()))).containsEntry(BREAD.getId(), List.of(added));
    }

    @Test
    void groupsTheMeasuresByFoodAndLeavesOutFoodsWithoutMeasures() {
        HouseholdMeasure added = service.add(USER, BREAD.getId(), SLICE);

        assertThat(service.findMeasures(USER, List.of(BREAD.getId(), WRAP.getId())))
                .containsOnlyKeys(BREAD.getId())
                .containsEntry(BREAD.getId(), List.of(added));
    }

    @Test
    void refusesAMeasureForAFoodMeasuredInPortions() {
        assertThatThrownBy(() -> service.add(USER, WRAP.getId(), SLICE))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Only a food measured in grams or milliliters has household measures");
    }

    @Test
    void addsOnlyTheMeasuresTheFoodDoesNotHave() {
        HouseholdMeasure seeded = new HouseholdMeasure(UUID.randomUUID(), BREAD.getId(), SLICE, false);
        repository.seedMeasure(seeded);
        HouseholdMeasure sameName = HouseholdMeasure.create(BREAD.getId(), new Measure("FATIA", "FATIAS", BigDecimal.TEN));
        HouseholdMeasure loaf = HouseholdMeasure.create(BREAD.getId(), new Measure("pacote", "pacotes", new BigDecimal("500")));
        HouseholdMeasure loafAgain = HouseholdMeasure.create(BREAD.getId(), new Measure("Pacote", "Pacotes", new BigDecimal("400")));

        service.addMissing(USER, List.of(sameName, loaf, loafAgain));

        assertThat(service.findMeasures(USER, List.of(BREAD.getId())).get(BREAD.getId())).containsExactly(seeded, loaf);
    }

    @Test
    void readsTheStoredMeasuresOnceForTheWholeList() {
        int[] reads = {0};
        InMemoryFoodRepository counting = new InMemoryFoodRepository() {
            @Override
            public List<HouseholdMeasure> findMeasures(UserId user, Collection<UUID> foodIds) {
                reads[0]++;
                return super.findMeasures(user, foodIds);
            }
        };
        counting.seedTaco(BREAD);

        new HouseholdMeasureService(counting).addMissing(USER, List.of(HouseholdMeasure.create(BREAD.getId(), SLICE),
                HouseholdMeasure.create(BREAD.getId(), new Measure("pacote", "pacotes", new BigDecimal("500")))));

        assertThat(reads[0]).isEqualTo(1);
    }

    @Test
    void refusesToAddAMissingMeasureToAFoodMeasuredInPortions() {
        assertThatThrownBy(() -> service.addMissing(USER, List.of(HouseholdMeasure.create(WRAP.getId(), SLICE))))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Only a food measured in grams or milliliters has household measures");
    }

    @Test
    void refusesToAddAMissingMeasureToAnUnknownFood() {
        List<HouseholdMeasure> ofAnUnknownFood = List.of(HouseholdMeasure.create(UUID.randomUUID(), SLICE));

        assertThatThrownBy(() -> service.addMissing(USER, ofAnUnknownFood)).isInstanceOf(FoodNotFoundException.class);
    }

    @Test
    void refusesAMeasureForAnUnknownFood() {
        UUID unknown = UUID.randomUUID();

        assertThatThrownBy(() -> service.add(USER, unknown, SLICE)).isInstanceOf(FoodNotFoundException.class);
    }

    @Test
    void theUserCanCorrectASeededMeasureWithTheSameName() {
        repository.seedMeasure(new HouseholdMeasure(UUID.randomUUID(), BREAD.getId(), SLICE, false));
        Measure corrected = new Measure("FATIA", "FATIAS", BigDecimal.TEN);

        HouseholdMeasure added = service.add(USER, BREAD.getId(), corrected);

        assertThat(service.findMeasures(USER, List.of(BREAD.getId())).get(BREAD.getId())).containsExactly(added);
    }

    @Test
    void refusesASecondMeasureOfTheUserWithTheSameName() {
        service.add(USER, BREAD.getId(), SLICE);
        Measure sameName = new Measure("FATIA", "FATIAS", BigDecimal.TEN);

        assertThatThrownBy(() -> service.add(USER, BREAD.getId(), sameName))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Pão de forma already has a measure named FATIA");
    }

    @Test
    void theMeasureOfTheUserReplacesASeededOneWithTheSameName() {
        HouseholdMeasure own = service.add(USER, BREAD.getId(), SLICE);
        repository.seedMeasure(new HouseholdMeasure(UUID.randomUUID(), BREAD.getId(),
                new Measure("Fatia", "Fatias", BigDecimal.TEN), false));

        assertThat(service.findMeasures(USER, List.of(BREAD.getId()))).containsEntry(BREAD.getId(), List.of(own));
    }

    @Test
    void theMeasureOfTheUserKeepsTheSeededOneOfAnotherFood() {
        HouseholdMeasure own = service.add(USER, BREAD.getId(), SLICE);
        HouseholdMeasure seeded = new HouseholdMeasure(UUID.randomUUID(), WRAP.getId(), SLICE, false);
        repository.seedMeasure(seeded);

        assertThat(service.findMeasures(USER, List.of(BREAD.getId(), WRAP.getId())))
                .containsEntry(BREAD.getId(), List.of(own))
                .containsEntry(WRAP.getId(), List.of(seeded));
    }

    @Test
    void anotherUserCanUseTheSameNameForTheirOwnMeasure() {
        service.add(UserId.random(), BREAD.getId(), SLICE);

        assertThat(service.add(USER, BREAD.getId(), SLICE).measure()).isEqualTo(SLICE);
    }

    @Test
    void removesAMeasureOfTheUser() {
        HouseholdMeasure added = service.add(USER, BREAD.getId(), SLICE);

        service.remove(USER, BREAD.getId(), added.id());

        assertThat(service.findMeasures(USER, List.of(BREAD.getId()))).isEmpty();
    }

    @Test
    void removingAMeasureThatIsNotOfTheUserIsNotFound() {
        HouseholdMeasure seeded = new HouseholdMeasure(UUID.randomUUID(), BREAD.getId(), SLICE, false);
        repository.seedMeasure(seeded);
        UUID breadId = BREAD.getId();
        UUID seededId = seeded.id();

        assertThatThrownBy(() -> service.remove(USER, breadId, seededId))
                .isInstanceOf(MeasureNotFoundException.class)
                .hasMessage("Household measure not found: " + seededId);
    }
}
