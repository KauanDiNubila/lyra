package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.ListDiaryDaysUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
class ListDiaryDaysService implements ListDiaryDaysUseCase {

    static final int MAX_DAYS = 62;

    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    public List<DiaryDay> listDays(UserId userId, LocalDate from, LocalDate to) {
        if (from == null || to == null || from.isAfter(to)) {
            throw new InvalidInputException("from must be on or before to");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw new InvalidInputException("The range can have at most " + MAX_DAYS + " days");
        }
        Map<LocalDate, List<DiaryEntry>> byDate = diaryEntryRepository.findBetween(userId, from, to).stream()
                .collect(Collectors.groupingBy(DiaryEntry::getDate, TreeMap::new, Collectors.toList()));
        return byDate.entrySet().stream().map(day -> new DiaryDay(day.getKey(), day.getValue())).toList();
    }
}
