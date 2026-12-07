package app.lyra.food.application.service;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class FindTacoFoodServiceTest {

    private final InMemoryFoodRepository repository = new InMemoryFoodRepository();
    private final FindTacoFoodService service = new FindTacoFoodService(repository);

    @Test
    void findsTheTacoFoodWithThatNumber() {
        Food rice = taco("Arroz, tipo 1, cozido", "3");
        repository.seedTaco(rice);
        repository.seedTaco(taco("Batata, inglesa, cozida", "91"));

        assertThat(service.findTaco(3)).contains(rice);
    }

    @Test
    void findsNothingForAnUnknownNumber() {
        repository.seedTaco(taco("Arroz, tipo 1, cozido", "3"));

        assertThat(service.findTaco(4)).isEmpty();
    }

    private static Food taco(String name, String number) {
        return new Food(UUID.randomUUID(), name, FoodSource.TACO, new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM),
                new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null), number);
    }
}
