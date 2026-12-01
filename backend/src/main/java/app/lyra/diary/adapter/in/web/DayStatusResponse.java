package app.lyra.diary.adapter.in.web;

import app.lyra.diary.domain.DayStatus;
import app.lyra.diary.domain.DiaryDay;

import java.time.LocalDate;

record DayStatusResponse(LocalDate date, DayStatus status) {

    static DayStatusResponse from(DiaryDay day) {
        return new DayStatusResponse(day.date(), day.status());
    }
}
