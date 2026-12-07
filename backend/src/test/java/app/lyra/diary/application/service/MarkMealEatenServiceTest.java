package app.lyra.diary.application.service;

import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.MealNotFoundException;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.application.port.in.GetActivePlanUseCase;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MarkMealEatenServiceTest {

    private static final UserId USER = UserId.random();
    private static final LocalDate DATE = LocalDate.of(2026, 11, 19);
    private static final Food OATS = Food.custom("Aveia", grams("100"),
            new Nutrients(new BigDecimal("394"), new BigDecimal("14"), new BigDecimal("67"), new BigDecimal("8.5"), null, null));

    private final InMemoryDiaryEntryRepository repository = new InMemoryDiaryEntryRepository();
    private final GetActivePlanUseCase noPlan = userId -> Optional.empty();
    private final MarkMealEatenService service = new MarkMealEatenService(new GetDiaryDayService(noPlan, (userId, ids) -> Map.of(), repository), repository);

    @Test
    void marksEveryEntryOfTheMealAndLeavesTheOtherMeals() {
        DiaryEntry oats = saved(DiaryEntry.fromPlan(OATS, DATE, "Café da manhã", grams("40"), 0, false));
        DiaryEntry banana = saved(DiaryEntry.fromPlan(OATS, DATE, "Café da manhã", grams("10"), 1, false));
        DiaryEntry lunch = saved(DiaryEntry.fromPlan(OATS, DATE, "Almoço", grams("50"), 2, false));

        DiaryDay day = service.markMeal(USER, DATE, " Café da manhã ", true);

        assertThat(repository.findById(USER, oats.getId()).orElseThrow().isEaten()).isTrue();
        assertThat(repository.findById(USER, banana.getId()).orElseThrow().isEaten()).isTrue();
        assertThat(repository.findById(USER, lunch.getId()).orElseThrow().isEaten()).isFalse();
        assertThat(day.eatenTotal().kcal()).isEqualByComparingTo("197");
    }

    @Test
    void unmarksTheMeal() {
        DiaryEntry extra = saved(DiaryEntry.log(OATS, DATE, "Lanche", grams("40")));

        service.markMeal(USER, DATE, "Lanche", false);

        assertThat(repository.findById(USER, extra.getId()).orElseThrow().isEaten()).isFalse();
    }

    @Test
    void failsForAMealThatIsNotInThatDay() {
        saved(DiaryEntry.log(OATS, DATE.plusDays(1), "Lanche", grams("40")));

        assertThatThrownBy(() -> service.markMeal(USER, DATE, "Lanche", true))
                .isInstanceOf(MealNotFoundException.class)
                .hasMessage("No meal named Lanche on 2026-11-19");
    }

    @Test
    void doesNotTouchTheEntriesOfAnotherUser() {
        DiaryEntry other = DiaryEntry.log(OATS, DATE, "Lanche", grams("40"));
        repository.save(UserId.random(), other);

        assertThatThrownBy(() -> service.markMeal(USER, DATE, "Lanche", false)).isInstanceOf(MealNotFoundException.class);
    }

    @Test
    void requiresTheMealName() {
        assertThatThrownBy(() -> service.markMeal(USER, DATE, null, true)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> service.markMeal(USER, DATE, "  ", true)).isInstanceOf(InvalidInputException.class);
    }

    private DiaryEntry saved(DiaryEntry entry) {
        repository.save(USER, entry);
        return entry;
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
