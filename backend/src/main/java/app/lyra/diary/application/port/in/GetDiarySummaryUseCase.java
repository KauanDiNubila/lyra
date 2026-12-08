package app.lyra.diary.application.port.in;

import app.lyra.diary.domain.DiarySummary;
import app.lyra.shared.domain.UserId;

import java.time.LocalDate;

public interface GetDiarySummaryUseCase {

    DiarySummary getSummary(UserId userId, LocalDate from, LocalDate to);
}
