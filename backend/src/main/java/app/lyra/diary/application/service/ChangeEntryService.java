package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.ChangeEntryUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.DiaryEntryNotFoundException;
import app.lyra.food.application.port.in.FindFoodUseCase;
import app.lyra.food.domain.Food;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
class ChangeEntryService implements ChangeEntryUseCase {

    private final FindFoodUseCase findFood;
    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    public DiaryEntry change(UserId userId, UUID entryId, ChangeEntryCommand command) {
        DiaryEntry entry = diaryEntryRepository.findById(userId, entryId).orElseThrow(() -> new DiaryEntryNotFoundException(entryId));
        DiaryEntry changed = entry;
        if (command.foodId() != null) {
            Food food = findFood.findById(userId, command.foodId());
            changed = changed.withFood(food, command.quantity());
        } else if (command.quantity() != null) {
            changed = changed.withQuantity(command.quantity());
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
}
