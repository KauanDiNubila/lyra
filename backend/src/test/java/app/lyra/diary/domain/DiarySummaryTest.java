package app.lyra.diary.domain;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DiarySummaryTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, 12, 7);
    private static final LocalDate SUNDAY = MONDAY.plusDays(6);
    private static final Food RICE = Food.custom("Arroz", grams("100"),
            new Nutrients(new BigDecimal("100"), new BigDecimal("2"), new BigDecimal("28"), new BigDecimal("1"), null, null));

    @Test
    void sumsAndAveragesOnlyTheLoggedDays() {
        DiaryDay complete = day(MONDAY, DiaryEntry.fromPlan(RICE, MONDAY, "Almoço", grams("200"), 0, true));
        DiaryDay partial = day(MONDAY.plusDays(1),
                DiaryEntry.fromPlan(RICE, MONDAY.plusDays(1), "Almoço", grams("100"), 0, true),
                DiaryEntry.fromPlan(RICE, MONDAY.plusDays(1), "Jantar", grams("300"), 1, false));
        DiaryDay notMarked = day(MONDAY.plusDays(2), DiaryEntry.fromPlan(RICE, MONDAY.plusDays(2), "Almoço", grams("500"), 0, false));

        DiarySummary summary = new DiarySummary(MONDAY, SUNDAY, List.of(complete, partial, notMarked));

        assertThat(summary.loggedDays()).isEqualTo(2);
        assertThat(summary.eatenTotal().kcal()).isEqualByComparingTo("300");
        assertThat(summary.plannedTotal().kcal()).isEqualByComparingTo("600");
        assertThat(summary.eatenAverage().kcal()).isEqualByComparingTo("150");
        assertThat(summary.plannedAverage().kcal()).isEqualByComparingTo("300");
        assertThat(summary.days()).containsExactly(complete, partial, notMarked);
    }

    @Test
    void countsAnExtraAsEatenWithNothingPlanned() {
        DiaryDay extraOnly = day(MONDAY, DiaryEntry.log(RICE, MONDAY, "Lanche", grams("50")));

        DiarySummary summary = new DiarySummary(MONDAY, SUNDAY, List.of(extraOnly));

        assertThat(summary.eatenAverage().kcal()).isEqualByComparingTo("50");
        assertThat(summary.plannedAverage().kcal()).isEqualByComparingTo("0");
    }

    @Test
    void averagesThePlanOnlyOverTheDaysThatHaveOne() {
        DiaryDay planned = day(MONDAY, DiaryEntry.fromPlan(RICE, MONDAY, "Almoço", grams("200"), 0, true));
        DiaryDay extraOnly = day(MONDAY.plusDays(1), DiaryEntry.log(RICE, MONDAY.plusDays(1), "Lanche", grams("100")));

        DiarySummary summary = new DiarySummary(MONDAY, SUNDAY, List.of(planned, extraOnly));

        assertThat(summary.loggedDays()).isEqualTo(2);
        assertThat(summary.plannedDays()).isEqualTo(1);
        assertThat(summary.eatenAverage().kcal()).isEqualByComparingTo("150");
        assertThat(summary.plannedAverage().kcal()).isEqualByComparingTo("200");
    }

    @Test
    void isAllZeroWithoutLoggedDays() {
        DiarySummary summary = new DiarySummary(MONDAY, SUNDAY, List.of());

        assertThat(summary.loggedDays()).isZero();
        assertThat(summary.eatenTotal()).isEqualTo(Macros.ZERO);
        assertThat(summary.eatenAverage()).isEqualTo(Macros.ZERO);
        assertThat(summary.plannedAverage()).isEqualTo(Macros.ZERO);
    }

    @Test
    void refusesARangeThatEndsBeforeItStartsOrADayOutsideIt() {
        assertThatThrownBy(() -> new DiarySummary(SUNDAY, MONDAY, List.of()))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("from must be on or before to");
        assertThatThrownBy(() -> new DiarySummary(null, SUNDAY, List.of())).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new DiarySummary(MONDAY, null, List.of())).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new DiarySummary(MONDAY, SUNDAY, null)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new DiarySummary(MONDAY, SUNDAY, List.of(day(SUNDAY.plusDays(1)))))
                .isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> new DiarySummary(MONDAY, SUNDAY, List.of(day(MONDAY.minusDays(1)))))
                .isInstanceOf(InvalidInputException.class);
    }

    private static DiaryDay day(LocalDate date, DiaryEntry... entries) {
        return new DiaryDay(date, List.of(entries));
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
