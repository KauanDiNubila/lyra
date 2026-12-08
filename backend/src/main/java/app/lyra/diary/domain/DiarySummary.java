package app.lyra.diary.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.time.LocalDate;
import java.util.List;

public record DiarySummary(LocalDate from, LocalDate to, List<DiaryDay> days) {

    public DiarySummary {
        if (from == null || to == null || days == null || from.isAfter(to)) {
            throw new InvalidInputException("from must be on or before to");
        }
        if (days.stream().anyMatch(day -> day.date().isBefore(from) || day.date().isAfter(to))) {
            throw new InvalidInputException("Every day must be between " + from + " and " + to);
        }
        days = List.copyOf(days);
    }

    public int loggedDays() {
        return loggedDayList().size();
    }

    public int plannedDays() {
        return (int) loggedDayList().stream().filter(DiaryDay::hasPlan).count();
    }

    public Macros eatenTotal() {
        return loggedDayList().stream().map(DiaryDay::eatenTotal).reduce(Macros.ZERO, Macros::plus);
    }

    public Macros plannedTotal() {
        return loggedDayList().stream().map(DiaryDay::plannedTotal).reduce(Macros.ZERO, Macros::plus);
    }

    public Macros eatenAverage() {
        return averageOf(eatenTotal(), loggedDays());
    }

    public Macros plannedAverage() {
        return averageOf(plannedTotal(), plannedDays());
    }

    private static Macros averageOf(Macros total, int count) {
        return count == 0 ? Macros.ZERO : total.dividedBy(count);
    }

    private List<DiaryDay> loggedDayList() {
        return days.stream().filter(day -> day.status() != DayStatus.NOT_MARKED).toList();
    }
}
