package app.lyra.diary.adapter.in.web;

import app.lyra.diary.domain.Alternative;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.Origin;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

record EntryResponse(
        UUID id,
        LocalDate date,
        String mealName,
        UUID foodId,
        String foodName,
        QuantityJson quantity,
        MeasureJson measure,
        MacrosJson macros,
        Origin origin,
        PlannedResponse planned,
        boolean eaten,
        List<AlternativeResponse> alternatives) {

    static EntryResponse from(DiaryEntry entry) {
        return from(entry, List.of());
    }

    static EntryResponse from(DiaryEntry entry, List<Alternative> alternatives) {
        return new EntryResponse(entry.getId(), entry.getDate(), entry.getMealName(), entry.getFoodId(),
                entry.getFoodName(), QuantityJson.from(entry.getQuantity()), MeasureJson.from(entry.getMeasure()),
                MacrosJson.from(entry.macros()),
                entry.origin(), entry.getPlanned().map(PlannedResponse::from).orElse(null), entry.isEaten(),
                alternatives.stream().map(AlternativeResponse::from).toList());
    }
}
