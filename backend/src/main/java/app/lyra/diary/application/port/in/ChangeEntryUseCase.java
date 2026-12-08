package app.lyra.diary.application.port.in;

import app.lyra.diary.domain.DiaryEntry;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;

import java.util.UUID;

public interface ChangeEntryUseCase {

    DiaryEntry change(UserId userId, UUID entryId, ChangeEntryCommand command);

    record ChangeEntryCommand(UUID foodId, Quantity quantity, String measureName, String mealName, Boolean eaten) {

        public ChangeEntryCommand {
            if (foodId == null && quantity == null && measureName == null && mealName == null && eaten == null) {
                throw new InvalidInputException("Nothing to change: send a quantity, a food, a meal or eaten");
            }
            if (foodId != null && quantity == null) {
                throw new InvalidInputException("Changing the food needs the quantity");
            }
            if (measureName != null && quantity == null) {
                throw new InvalidInputException("Changing the measure needs the quantity");
            }
        }
    }
}
