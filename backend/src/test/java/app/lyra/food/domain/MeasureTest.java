package app.lyra.food.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MeasureTest {

    @Test
    void trimsTheNames() {
        Measure measure = new Measure("  colher de sopa ", " colheres de sopa", new BigDecimal("15"));

        assertThat(measure.name()).isEqualTo("colher de sopa");
        assertThat(measure.pluralName()).isEqualTo("colheres de sopa");
    }

    @Test
    void refusesBlankOrTooLongNames() {
        BigDecimal amount = BigDecimal.TEN;

        assertThatThrownBy(() -> new Measure(" ", "fatias", amount))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("The name of a household measure must have between 1 and 40 characters");
        assertThatThrownBy(() -> new Measure("fatia", "f".repeat(41), amount))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("The plural name of a household measure must have between 1 and 40 characters");
        assertThatThrownBy(() -> new Measure(null, "fatias", amount)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void refusesAnAmountThatIsNotPositive() {
        assertThatThrownBy(() -> new Measure("fatia", "fatias", BigDecimal.ZERO))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("A household measure must be worth more than zero");
        assertThatThrownBy(() -> new Measure("fatia", "fatias", null)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void comparesTheNameIgnoringCaseAndSpaces() {
        Measure slice = new Measure("Fatia", "Fatias", BigDecimal.TEN);

        assertThat(slice.hasName(" fatia ")).isTrue();
        assertThat(slice.hasName("fatias")).isFalse();
        assertThat(slice.hasName(null)).isFalse();
    }

    @Test
    void findsAMeasureOfAListByName() {
        UUID food = UUID.randomUUID();
        HouseholdMeasure slice = HouseholdMeasure.create(food, new Measure("fatia", "fatias", BigDecimal.TEN));
        List<HouseholdMeasure> measures = List.of(slice);

        assertThat(HouseholdMeasure.named(measures, "FATIA")).contains(slice.measure());
        assertThat(HouseholdMeasure.named(measures, "unidade")).isEmpty();
    }

    @Test
    void aHouseholdMeasureNeedsAnIdAFoodAndAValue() {
        Measure slice = new Measure("fatia", "fatias", BigDecimal.TEN);
        UUID id = UUID.randomUUID();

        assertThatThrownBy(() -> new HouseholdMeasure(null, id, slice, true)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new HouseholdMeasure(id, null, slice, true)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new HouseholdMeasure(id, id, null, true)).isInstanceOf(InvalidInputException.class);
        assertThat(HouseholdMeasure.create(id, slice).own()).isTrue();
    }
}
