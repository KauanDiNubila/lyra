package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.GetDiaryDayUseCase;
import app.lyra.diary.application.port.in.MarkMealEatenUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.MealNotFoundException;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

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
        String name = mealName.trim();
        if (diaryEntryRepository.markMealEaten(userId, date, name, eaten) == 0) {
            throw new MealNotFoundException(date, name);
        }
        return getDiaryDay.getDay(userId, date);
    }
}
