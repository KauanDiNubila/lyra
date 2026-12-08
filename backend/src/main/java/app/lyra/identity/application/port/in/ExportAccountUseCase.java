package app.lyra.identity.application.port.in;

import app.lyra.diary.domain.DiaryEntry;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.identity.domain.ProfilePicture;
import app.lyra.identity.domain.User;
import app.lyra.plan.domain.DietPlan;
import app.lyra.shared.domain.UserId;
import app.lyra.weight.domain.WeightEntry;

import java.util.List;
import java.util.Optional;

public interface ExportAccountUseCase {

    AccountExport export(UserId userId);

    record AccountExport(User user, Optional<ProfilePicture> picture, List<Food> customFoods, List<HouseholdMeasure> measures,
                         List<DietPlan> plans, List<DiaryEntry> diaryEntries,
                         List<WeightEntry> weights) {
    }
}
