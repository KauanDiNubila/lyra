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

        Food found = service.findOrCreate(USER, "milkshake mcdonald's", new Quantity(new BigDecimal("1.0"), MeasurementUnit.PORTION), MILKSHAKE);

        assertThat(found).isEqualTo(existing);
        assertThat(repository.all()).containsExactly(existing);
    }

    @Test
    void createsTheCustomFoodWhenOnlyAnotherUserHasItOrTheDataDiffers() {
        service.create(UserId.random(), "Milkshake McDonald's", ONE_PORTION, MILKSHAKE);
        service.create(USER, "Milkshake McDonald's", new Quantity(new BigDecimal("2"), MeasurementUnit.PORTION), MILKSHAKE);

        Food created = service.findOrCreate(USER, "Milkshake McDonald's", ONE_PORTION, MILKSHAKE);

        assertThat(repository.all()).hasSize(3).contains(created);
        assertThat(service.findOrCreate(USER, "Milkshake McDonald's", ONE_PORTION, MILKSHAKE)).isEqualTo(created);
    }

    @Test
    void findOrCreateRefusesAnInvalidFood() {
        assertThatThrownBy(() -> service.findOrCreate(USER, "", ONE_PORTION, MILKSHAKE)).isInstanceOf(InvalidInputException.class);

        assertThat(repository.all()).isEmpty();
    }
}
