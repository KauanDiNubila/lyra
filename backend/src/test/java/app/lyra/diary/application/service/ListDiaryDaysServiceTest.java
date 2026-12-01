package app.lyra.diary.application.service;

import app.lyra.diary.domain.DayStatus;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ListDiaryDaysServiceTest {

    private static final UserId USER = UserId.random();
    private static final LocalDate FIRST = LocalDate.of(2026, 12, 1);
    private static final Food OATS = Food.custom("Aveia", grams("100"),
            new Nutrients(new BigDecimal("394"), new BigDecimal("14"), new BigDecimal("67"), new BigDecimal("8.5"), null, null));

    private final InMemoryDiaryEntryRepository repository = new InMemoryDiaryEntryRepository();
    private final ListDiaryDaysService service = new ListDiaryDaysService(repository);

    @Test
    void groupsTheEntriesOfTheRangeIntoDaysInDateOrder() {
        repository.save(USER, DiaryEntry.fromPlan(OATS, FIRST.plusDays(2), "Almoço", grams("40"), 0, false));
        repository.save(USER, DiaryEntry.fromPlan(OATS, FIRST, "Café da manhã", grams("40"), 0, true));
        repository.save(USER, DiaryEntry.fromPlan(OATS, FIRST, "Almoço", grams("40"), 1, true));
        repository.save(USER, DiaryEntry.fromPlan(OATS, FIRST.plusDays(40), "Almoço", grams("40"), 0, true));

        List<DiaryDay> days = service.listDays(USER, FIRST, FIRST.plusDays(30));

        assertThat(days).extracting(DiaryDay::date).containsExactly(FIRST, FIRST.plusDays(2));
        assertThat(days).extracting(DiaryDay::status).containsExactly(DayStatus.COMPLETE, DayStatus.NOT_MARKED);
        assertThat(days.get(0).entries()).hasSize(2);
    }

    @Test
    void acceptsOneDayAndTheLongestRange() {
        assertThat(service.listDays(USER, FIRST, FIRST)).isEmpty();
        assertThat(service.listDays(USER, FIRST, FIRST.plusDays(ListDiaryDaysService.MAX_DAYS - 1))).isEmpty();
    }

    @Test
    void refusesARangeThatEndsBeforeItStartsOrIsTooLong() {
        assertThatThrownBy(() -> service.listDays(USER, FIRST, FIRST.minusDays(1)))
                .isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> service.listDays(USER, FIRST, FIRST.plusDays(ListDiaryDaysService.MAX_DAYS)))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("The range can have at most 62 days");
        assertThatThrownBy(() -> service.listDays(USER, null, FIRST)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> service.listDays(USER, FIRST, null)).isInstanceOf(InvalidInputException.class);
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
