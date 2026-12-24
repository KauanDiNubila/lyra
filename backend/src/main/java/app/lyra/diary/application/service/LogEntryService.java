package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.LogEntryUseCase;
import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.food.application.port.in.FindFoodUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
class LogEntryService implements LogEntryUseCase {

    private final FindFoodUseCase findFood;
    private final FindMeasuresUseCase findMeasures;
    private final DiaryEntryRepository diaryEntryRepository;

    @Override
    public DiaryEntry log(UserId userId, LogEntryCommand command) {
        Food food = findFood.findById(userId, command.foodId());
        Measure requested = command.measure();
        Measure measure = requested == null ? null : findMeasures.findNamed(userId, food, requested.name(), List.of());
        Quantity quantity = Measure.inWholesAndHalves(command.quantity(), requested, measure);
        DiaryEntry entry = DiaryEntry.log(food, command.date(), command.mealName(), quantity, measure);
        diaryEntryRepository.save(userId, entry);
        return entry;
    }
}
