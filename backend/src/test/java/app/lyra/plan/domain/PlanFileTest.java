package app.lyra.plan.domain;

import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlanFileTest {

    private static final DailyTargets TARGETS = new DailyTargets(BigDecimal.TEN, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE);
    private static final Quantity GRAMS = new Quantity(new BigDecimal("100"), MeasurementUnit.GRAM);
    private static final PlanFileFood RICE = new PlanFileFood.Taco(3, "Arroz");
    private static final PlanFileFood POTATO = new PlanFileFood.Taco(91, "Batata");
    private static final PlanFileFood BEANS = new PlanFileFood.Taco(561, "Feijão");

    @Test
    void listsEveryFoodOnceInTheOrderTheyAppearAlternativesIncluded() {
        PlanFileItem rice = new PlanFileItem(RICE, GRAMS, List.of(new PlanFileAlternative(POTATO, GRAMS)));
        PlanFileItem beans = new PlanFileItem(BEANS, GRAMS, null);
        PlanFile file = new PlanFile("Cutting", TARGETS, List.of(
                new PlanFileMeal("Almoço", null, List.of(rice, beans), null),
                new PlanFileMeal("Jantar", null, List.of(new PlanFileItem(POTATO, GRAMS, List.of())), null)));

        assertThat(file.foods()).containsExactly(RICE, POTATO, BEANS);
        assertThat(beans.alternatives()).isEmpty();
    }

    @Test
    void listsItsCustomFoodsOnce() {
        PlanFileFood whey = new PlanFileFood.Custom("Whey", GRAMS, new Nutrients(BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, BigDecimal.ONE, null, null));
        PlanFile file = new PlanFile("Cutting", TARGETS, List.of(
                new PlanFileMeal("Almoço", null, List.of(new PlanFileItem(RICE, GRAMS, null), new PlanFileItem(whey, GRAMS, null)), null),
                new PlanFileMeal("Jantar", null, List.of(new PlanFileItem(whey, GRAMS, null)), null)));

        assertThat(file.customFoods()).hasSize(1).first().isEqualTo(whey);
    }

    @Test
    void copiesItsListsSoTheyCannotChangeLater() {
        List<PlanFileItem> items = new ArrayList<>(List.of(new PlanFileItem(RICE, GRAMS, null)));
        PlanFileMeal meal = new PlanFileMeal("Almoço", null, items, null);

        items.clear();

        assertThat(meal.items()).hasSize(1);
    }

    @Test
    void refusesMoreFoodsThanAPlanCanHaveBeforeAnyOfThemIsLookedUp() {
        PlanFileItem twoFoods = new PlanFileItem(RICE, GRAMS, List.of(new PlanFileAlternative(POTATO, GRAMS)));
        PlanFileMeal lunch = new PlanFileMeal("Almoço", null, Collections.nCopies(150, twoFoods), null);
        PlanFileMeal dinner = new PlanFileMeal("Jantar", null, List.of(new PlanFileItem(BEANS, GRAMS, null)), null);

        assertThat(new PlanFile("Cutting", TARGETS, List.of(lunch)).meals()).containsExactly(lunch);

        List<PlanFileMeal> oneFoodTooMany = List.of(lunch, dinner);
        assertThatThrownBy(() -> new PlanFile("Cutting", TARGETS, oneFoodTooMany))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("A plan can have at most 300 foods, alternatives included");
    }

    @Test
    void needsTargetsMealsItemsAndFoods() {
        List<PlanFileMeal> noMeals = List.of();

        assertThatThrownBy(() -> new PlanFile("Cutting", null, noMeals)).isInstanceOf(InvalidInputException.class)
                .hasMessage("targets are required");
        assertThatThrownBy(() -> new PlanFile("Cutting", TARGETS, null)).isInstanceOf(InvalidInputException.class)
                .hasMessage("meals are required");
        assertThatThrownBy(() -> new PlanFileMeal("Almoço", null, null, null)).isInstanceOf(InvalidInputException.class)
                .hasMessage("A meal needs at least one item");
        assertThatThrownBy(() -> new PlanFileItem(null, GRAMS, null)).isInstanceOf(InvalidInputException.class)
                .hasMessage("Every item of the plan file needs a food");
        assertThatThrownBy(() -> new PlanFileAlternative(null, GRAMS)).isInstanceOf(InvalidInputException.class)
                .hasMessage("Every alternative of the plan file needs a food");
    }
}
