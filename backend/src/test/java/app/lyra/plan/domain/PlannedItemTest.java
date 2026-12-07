package app.lyra.plan.domain;

import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import static app.lyra.plan.domain.PlanFixtures.RICE_ID;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlannedItemTest {

    private static final Quantity HUNDRED_GRAMS = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);

    @Test
    void keepsTheFoodAndTheQuantity() {
        PlannedItem item = new PlannedItem(RICE_ID, HUNDRED_GRAMS);

        assertThat(item.foodId()).isEqualTo(RICE_ID);
        assertThat(item.quantity()).isEqualTo(HUNDRED_GRAMS);
    }

    @Test
    void rejectsAQuantityOfZero() {
        Quantity zero = new Quantity(BigDecimal.ZERO, MeasurementUnit.GRAM);

        assertThatThrownBy(() -> new PlannedItem(RICE_ID, zero))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("The planned quantity must be positive");
    }

    @Test
    void requiresTheFoodAndTheQuantity() {
        assertThatThrownBy(() -> new PlannedItem(null, HUNDRED_GRAMS))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("A planned item needs a food and a quantity");
        assertThatThrownBy(() -> new PlannedItem(RICE_ID, null)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void hasNoAlternativesUnlessGiven() {
        assertThat(new PlannedItem(RICE_ID, HUNDRED_GRAMS).alternatives()).isEmpty();
        assertThat(new PlannedItem(RICE_ID, HUNDRED_GRAMS, null).alternatives()).isEmpty();
    }

    @Test
    void keepsTheAlternativesInOrder() {
        PlannedAlternative potato = alternative(UUID.randomUUID());
        PlannedAlternative pasta = alternative(UUID.randomUUID());

        PlannedItem item = new PlannedItem(RICE_ID, HUNDRED_GRAMS, List.of(potato, pasta));

        assertThat(item.alternatives()).containsExactly(potato, pasta);
    }

    @Test
    void rejectsAnAlternativeWithTheFoodOfTheItem() {
        List<PlannedAlternative> sameFood = List.of(alternative(RICE_ID));

        assertThatThrownBy(() -> new PlannedItem(RICE_ID, HUNDRED_GRAMS, sameFood))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("An alternative must be a food different from the item and from the other alternatives");
    }

    @Test
    void rejectsTheSameAlternativeTwice() {
        UUID potato = UUID.randomUUID();
        List<PlannedAlternative> repeated = List.of(alternative(potato), alternative(potato));

        assertThatThrownBy(() -> new PlannedItem(RICE_ID, HUNDRED_GRAMS, repeated)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void acceptsTenAlternativesButNotEleven() {
        List<PlannedAlternative> ten = Collections.nCopies(10, 0).stream().map(any -> alternative(UUID.randomUUID())).toList();
        List<PlannedAlternative> eleven = Collections.nCopies(11, 0).stream().map(any -> alternative(UUID.randomUUID())).toList();

        assertThat(new PlannedItem(RICE_ID, HUNDRED_GRAMS, ten).alternatives()).hasSize(10);
        assertThatThrownBy(() -> new PlannedItem(RICE_ID, HUNDRED_GRAMS, eleven))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("An item can have at most 10 alternatives");
    }

    @Test
    void anAlternativeNeedsAFoodAndAPositiveQuantity() {
        Quantity zero = new Quantity(BigDecimal.ZERO, MeasurementUnit.GRAM);

        assertThatThrownBy(() -> new PlannedAlternative(null, HUNDRED_GRAMS))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("An alternative needs a food and a quantity");
        assertThatThrownBy(() -> new PlannedAlternative(RICE_ID, null)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new PlannedAlternative(RICE_ID, zero))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("The alternative quantity must be positive");
    }

    private static PlannedAlternative alternative(UUID foodId) {
        return new PlannedAlternative(foodId, HUNDRED_GRAMS);
    }
}
