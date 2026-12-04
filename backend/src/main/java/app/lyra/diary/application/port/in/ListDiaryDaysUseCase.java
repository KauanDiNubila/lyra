package app.lyra.diary.application.port.in;

import app.lyra.diary.domain.DiaryDay;
import app.lyra.shared.domain.UserId;

import java.time.LocalDate;
import java.util.List;

public interface ListDiaryDaysUseCase {

    List<DiaryDay> listDays(UserId userId, LocalDate from, LocalDate to);
}
