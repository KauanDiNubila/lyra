package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlanPeriodTest {

    private static final LocalDate START = LocalDate.of(2026, 12, 7);
    private static final LocalDate END = LocalDate.of(2026, 12, 13);

    @Test
    void coversEveryDayFromTheStartToTheEnd() {
        PlanPeriod week = new PlanPeriod(START, END);

        assertThat(week.covers(START)).isTrue();
        assertThat(week.covers(END)).isTrue();
        assertThat(week.covers(START.minusDays(1))).isFalse();
        assertThat(week.covers(END.plusDays(1))).isFalse();
    }

    @Test
    void withoutAnEndCoversEveryDayFromTheStart() {
        PlanPeriod openEnded = new PlanPeriod(START, null);

        assertThat(openEnded.covers(START.plusYears(1))).isTrue();
        assertThat(openEnded.covers(START.minusDays(1))).isFalse();
    }

    @Test
    void needsAStartDate() {
        assertThatThrownBy(() -> new PlanPeriod(null, END))
                .isInstanceOf(InvalidInputException.class).hasMessage("A plan period needs a start date");
    }

    @Test
    void cannotEndBeforeItStarts() {
        assertThatThrownBy(() -> new PlanPeriod(END, START))
                .isInstanceOf(InvalidInputException.class).hasMessage("A plan period cannot end before it starts");
    }
}
