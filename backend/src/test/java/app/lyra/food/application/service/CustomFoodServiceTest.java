package app.lyra.food.application.service;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CustomFoodServiceTest {

    private static final UserId USER = UserId.random();

    private static final Quantity ONE_PORTION = new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION);
    private static final Nutrients MILKSHAKE = new Nutrients(
            new BigDecimal("590"), new BigDecimal("13"), new BigDecimal("98"), new BigDecimal("16"), null, null);

    private final InMemoryFoodRepository repository = new InMemoryFoodRepository();
    private final CustomFoodService service = new CustomFoodService(repository);

    @Test
    void createsAndStoresACustomFood() {
        Food food = service.create(USER, "Milkshake McDonald's", ONE_PORTION, MILKSHAKE);

        assertThat(food.getSource()).isEqualTo(FoodSource.CUSTOM);
        assertThat(repository.all()).containsExactly(food);
    }

    @Test
    void storesNothingWhenTheFoodIsInvalid() {
        assertThatThrownBy(() -> service.create(USER, "", ONE_PORTION, MILKSHAKE)).isInstanceOf(InvalidInputException.class);

        assertThat(repository.all()).isEmpty();
    }

    @Test
    void findsTheCustomFoodOfTheUserWithTheSameData() {
        Food existing = service.create(USER, "Milkshake McDonald's", ONE_PORTION, MILKSHAKE);

        Food candidate = Food.custom("milkshake mcdonald's", new Quantity(new BigDecimal("1.0"), MeasurementUnit.PORTION), MILKSHAKE);

        assertThat(service.findOrCreate(USER, List.of(candidate))).containsExactly(Map.entry(candidate, existing));
        assertThat(repository.all()).containsExactly(existing);
    }

    @Test
    void createsTheCustomFoodWhenOnlyAnotherUserHasItOrTheDataDiffers() {
        service.create(UserId.random(), "Milkshake McDonald's", ONE_PORTION, MILKSHAKE);
        service.create(USER, "Milkshake McDonald's", new Quantity(new BigDecimal("2"), MeasurementUnit.PORTION), MILKSHAKE);

        Food candidate = Food.custom("Milkshake McDonald's", ONE_PORTION, MILKSHAKE);

        assertThat(service.findOrCreate(USER, List.of(candidate))).containsExactly(Map.entry(candidate, candidate));
        assertThat(repository.all()).hasSize(3).contains(candidate);
    }

    @Test
    void createsOnceTwoFoodsOfTheListWithTheSameData() {
        Food first = Food.custom("Milkshake", ONE_PORTION, MILKSHAKE);
        Food second = Food.custom("MILKSHAKE", ONE_PORTION, MILKSHAKE);

        assertThat(service.findOrCreate(USER, List.of(first, second))).isEqualTo(Map.of(first, first, second, first));
        assertThat(repository.all()).containsExactly(first);
    }

    @Test
    void readsTheStoredFoodsOnceForTheWholeList() {
        int[] reads = {0};
        CustomFoodService counting = new CustomFoodService(new InMemoryFoodRepository() {
            @Override
            public List<Food> findCustom(UserId user) {
                reads[0]++;
                return super.findCustom(user);
            }
        });

        counting.findOrCreate(USER, List.of(Food.custom("Milkshake", ONE_PORTION, MILKSHAKE), Food.custom("Sundae", ONE_PORTION, MILKSHAKE)));

        assertThat(reads[0]).isEqualTo(1);
    }
}
