package app.lyra.diary.adapter.in.web;

import app.lyra.diary.domain.DayStatus;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiarySummary;

import java.time.LocalDate;
import java.util.List;

record DiarySummaryResponse(LocalDate from, LocalDate to, int loggedDays, int plannedDays, MacrosJson eatenTotal,
                            MacrosJson plannedTotal, MacrosJson eatenAverage, MacrosJson plannedAverage,
                            List<SummaryDay> days) {

    static DiarySummaryResponse from(DiarySummary summary) {
        return new DiarySummaryResponse(summary.from(), summary.to(), summary.loggedDays(), summary.plannedDays(),
                MacrosJson.from(summary.eatenTotal()), MacrosJson.from(summary.plannedTotal()),
                MacrosJson.from(summary.eatenAverage()), MacrosJson.from(summary.plannedAverage()),
                summary.days().stream().map(SummaryDay::from).toList());
    }

    record SummaryDay(LocalDate date, DayStatus status, MacrosJson eaten, MacrosJson planned) {

        static SummaryDay from(DiaryDay day) {
            return new SummaryDay(day.date(), day.status(), MacrosJson.from(day.eatenTotal()),
                    MacrosJson.from(day.plannedTotal()));
        }
    }
}
