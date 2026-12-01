package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.GetDiaryDayUseCase;
import app.lyra.diary.application.port.in.MarkMealEatenUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.MealNotFoundException;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
class MarkMealEatenService implements MarkMealEatenUseCase {

    private final GetDiaryDayUseCase getDiaryDay;
    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    @Transactional
    public DiaryDay markMeal(UserId userId, LocalDate date, String mealName, boolean eaten) {
        if (mealName == null || mealName.isBlank()) {
            throw new InvalidInputException("The meal name is required");
        }
        List<DiaryEntry> meal = diaryEntryRepository.findByDate(userId, date).stream()
                .filter(entry -> entry.getMealName().equals(mealName.trim()))
                .toList();
        if (meal.isEmpty()) {
            throw new MealNotFoundException(date, mealName);
        }
        for (DiaryEntry entry : meal) {
            diaryEntryRepository.save(userId, entry.withEaten(eaten));
        }
        return getDiaryDay.getDay(userId, date);
    }
}
