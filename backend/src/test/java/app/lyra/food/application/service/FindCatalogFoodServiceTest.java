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

class FindCatalogFoodServiceTest {

    private final InMemoryFoodRepository repository = new InMemoryFoodRepository();
    private final FindCatalogFoodService service = new FindCatalogFoodService(repository);

    @Test
    void findsTheCatalogFoodWithThatSlug() {
        Food whopper = catalog("Whopper (Burger King)", "bk-whopper");
        repository.seedCatalog(whopper);
        repository.seedCatalog(catalog("Big Mac (McDonald's)", "mcd-big-mac"));

        assertThat(service.findCatalog("bk-whopper")).contains(whopper);
    }

    @Test
    void findsNothingForAnUnknownSlug() {
        repository.seedCatalog(catalog("Whopper (Burger King)", "bk-whopper"));

        assertThat(service.findCatalog("bk-whopper-duplo")).isEmpty();
    }

    private static Food catalog(String name, String slug) {
        return new Food(UUID.randomUUID(), name, FoodSource.CATALOG, new Quantity(BigDecimal.ONE, MeasurementUnit.PORTION),
                new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null), slug);
    }
}
