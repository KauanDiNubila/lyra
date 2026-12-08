package app.lyra.diary.application.service;

import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.DiarySummary;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GetDiarySummaryServiceTest {

    private static final UserId USER = UserId.random();
    private static final LocalDate FIRST = LocalDate.of(2026, 12, 1);
    private static final Food RICE = Food.custom("Arroz", grams("100"),
            new Nutrients(new BigDecimal("100"), new BigDecimal("2"), new BigDecimal("28"), new BigDecimal("1"), null, null));

    private final InMemoryDiaryEntryRepository repository = new InMemoryDiaryEntryRepository();
    private final GetDiarySummaryService service = new GetDiarySummaryService(new ListDiaryDaysService(repository));

    @Test
    void summarizesTheDaysOfTheUserInTheRange() {
        repository.save(USER, DiaryEntry.fromPlan(RICE, FIRST, "Almoço", grams("200"), 0, true));
        repository.save(USER, DiaryEntry.fromPlan(RICE, FIRST.plusDays(1), "Almoço", grams("100"), 0, true));
        repository.save(USER, DiaryEntry.fromPlan(RICE, FIRST.plusDays(7), "Almoço", grams("900"), 0, true));
        repository.save(UserId.random(), DiaryEntry.fromPlan(RICE, FIRST, "Almoço", grams("900"), 0, true));

        DiarySummary summary = service.getSummary(USER, FIRST, FIRST.plusDays(6));

        assertThat(summary.from()).isEqualTo(FIRST);
        assertThat(summary.to()).isEqualTo(FIRST.plusDays(6));
        assertThat(summary.loggedDays()).isEqualTo(2);
        assertThat(summary.eatenTotal().kcal()).isEqualByComparingTo("300");
        assertThat(summary.eatenAverage().kcal()).isEqualByComparingTo("150");
    }

    @Test
    void keepsTheLimitsOfTheDayList() {
        assertThatThrownBy(() -> service.getSummary(USER, FIRST, FIRST.minusDays(1)))
                .isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> service.getSummary(USER, FIRST, FIRST.plusDays(ListDiaryDaysService.MAX_DAYS)))
                .isInstanceOf(InvalidInputException.class);
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
