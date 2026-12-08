package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.ChangeEntryUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.DiaryEntryNotFoundException;
import app.lyra.food.application.port.in.FindFoodUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.Measure;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
class ChangeEntryService implements ChangeEntryUseCase {

    private final FindFoodUseCase findFood;
    private final FindMeasuresUseCase findMeasures;
    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    public DiaryEntry change(UserId userId, UUID entryId, ChangeEntryCommand command) {
        DiaryEntry entry = diaryEntryRepository.findById(userId, entryId).orElseThrow(() -> new DiaryEntryNotFoundException(entryId));
        DiaryEntry changed = entry;
        if (command.foodId() != null) {
            Food food = findFood.findById(userId, command.foodId());
            changed = changed.withFood(food, command.quantity(), measureOf(userId, entry, food, command.measureName()));
        } else if (command.quantity() != null) {
            Measure measure = command.measureName() == null
                    ? null
                    : measureOf(userId, entry, findFood.findById(userId, entry.getFoodId()), command.measureName());
            changed = changed.withQuantity(command.quantity(), measure);
        }
        if (command.mealName() != null) {
            changed = changed.withMealName(command.mealName());
        }
        if (command.eaten() != null) {
            changed = changed.withEaten(command.eaten());
        }
        diaryEntryRepository.save(userId, changed);
        return changed;
    }

    private Measure measureOf(UserId userId, DiaryEntry entry, Food food, String measureName) {
        return measureName == null ? null : findMeasures.findNamed(userId, food, measureName, entry.storedMeasuresOf(food.getId()));
    }
}
