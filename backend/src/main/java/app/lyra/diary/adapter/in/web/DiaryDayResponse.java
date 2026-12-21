package app.lyra.diary.adapter.in.web;

import app.lyra.diary.domain.DayStatus;
import app.lyra.diary.domain.DiaryDay;

import java.time.LocalDate;
import java.util.List;

record DiaryDayResponse(
        LocalDate date,
        DayStatus status,
        List<MealResponse> meals,
        MacrosJson total,
        MacrosJson eatenTotal,
        MacrosJson plannedTotal,
        MacrosJson differenceFromPlan,
        MacrosJson targets,
        MacrosJson differenceFromTargets) {

    static DiaryDayResponse from(DiaryDay day) {
        List<MealResponse> meals = day.meals().stream().map(meal -> MealResponse.from(meal, day)).toList();
        return new DiaryDayResponse(day.date(), day.status(), meals, MacrosJson.from(day.total()), MacrosJson.from(day.eatenTotal()),
                MacrosJson.from(day.plannedTotal()), MacrosJson.from(day.differenceFromPlan()),
                day.targets().map(MacrosJson::from).orElse(null),
                day.differenceFromTargets().map(MacrosJson::from).orElse(null));
    }

    record MealResponse(
            String name,
            List<EntryResponse> entries,
            MacrosJson total,
            MacrosJson eatenTotal,
            MacrosJson plannedTotal,
            MacrosJson differenceFromPlan,
            String notes) {

        static MealResponse from(DiaryDay.Meal meal, DiaryDay day) {
            List<EntryResponse> entries = meal.entries().stream()
                    .map(entry -> EntryResponse.from(entry, day.alternativesOf(entry)))
                    .toList();
            return new MealResponse(meal.name(), entries, MacrosJson.from(meal.total()), MacrosJson.from(meal.eatenTotal()),
                    MacrosJson.from(meal.plannedTotal()), MacrosJson.from(meal.differenceFromPlan()), meal.notes());
        }
    }
}
