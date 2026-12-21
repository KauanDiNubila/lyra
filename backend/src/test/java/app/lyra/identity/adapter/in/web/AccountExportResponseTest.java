package app.lyra.identity.adapter.in.web;

import static org.assertj.core.api.Assertions.assertThat;

import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AccountExportResponseTest {

    @Test
    void exportsTheNotesOfAMeal() {
        PlannedItem item = new PlannedItem(UUID.randomUUID(), new Quantity(BigDecimal.TEN, MeasurementUnit.GRAM));
        PlannedMeal meal = new PlannedMeal("Almoço", null, List.of(item), "Comer devagar");

        assertThat(AccountExportResponse.ExportMealJson.from(meal).notes()).isEqualTo("Comer devagar");
    }
}
