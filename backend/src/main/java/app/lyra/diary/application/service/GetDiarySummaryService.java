package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.GetDiarySummaryUseCase;
import app.lyra.diary.application.port.in.ListDiaryDaysUseCase;
import app.lyra.diary.domain.DiarySummary;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
class GetDiarySummaryService implements GetDiarySummaryUseCase {

    private final ListDiaryDaysUseCase listDiaryDays;

    @Override
    public DiarySummary getSummary(UserId userId, LocalDate from, LocalDate to) {
        return new DiarySummary(from, to, listDiaryDays.listDays(userId, from, to));
    }
}
