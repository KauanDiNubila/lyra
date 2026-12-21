package app.lyra.diary.application.service;

import app.lyra.diary.domain.Alternative;
import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.Macros;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.application.port.in.GetActivePlanUseCase;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlannedAlternative;
import app.lyra.plan.domain.PlannedItem;
import app.lyra.plan.domain.PlannedMeal;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class GetDiaryDayServiceTest {

    private static final UserId USER = UserId.random();

    private static final LocalDate DATE = LocalDate.of(2026, 11, 19);
    private static final Food RICE = Food.custom("Arroz", grams("100"),
            new Nutrients(new BigDecimal("128"), new BigDecimal("2"), new BigDecimal("28"), new BigDecimal("0.2"), null, null));
    private static final DietPlan ACTIVE_PLAN = DietPlan.create("Cutting",
            new DailyTargets(new BigDecimal("2000"), new BigDecimal("140"), new BigDecimal("200"), new BigDecimal("60")),
            List.of(new PlannedMeal("Almoço", null, List.of(new PlannedItem(RICE.getId(), grams("150"))), null)))
            .activated();

    private static final Food POTATO = Food.custom("Batata", grams("100"),
            new Nutrients(new BigDecimal("52"), new BigDecimal("1.2"), new BigDecimal("12"), BigDecimal.ZERO, null, null));
    private static final DietPlan PLAN_WITH_POTATO = DietPlan.create("Cutting",
            new DailyTargets(new BigDecimal("2000"), new BigDecimal("140"), new BigDecimal("200"), new BigDecimal("60")),
            List.of(new PlannedMeal("Almoço", null, List.of(
                    new PlannedItem(RICE.getId(), grams("150"), List.of(new PlannedAlternative(POTATO.getId(), grams("400"))))), null)))
            .activated();

    private final InMemoryDiaryEntryRepository repository = new InMemoryDiaryEntryRepository();

    @Test
    void returnsTheEntriesOfThatDateOnly() {
        DiaryEntry today = DiaryEntry.log(RICE, DATE, "Almoço", grams("100"));
        repository.save(USER, today);
        repository.save(USER, DiaryEntry.log(RICE, DATE.minusDays(1), "Almoço", grams("100")));

        DiaryDay day = service(Optional.empty()).getDay(USER, DATE);

        assertThat(day.date()).isEqualTo(DATE);
        assertThat(day.entries()).containsExactly(today);
    }

    @Test
    void givesEachMealTheNotesOfTheSameMealOfTheActivePlan() {
        DietPlan plan = DietPlan.create("Cutting", ACTIVE_PLAN.getTargets(),
                List.of(new PlannedMeal("Almoço", null, List.of(new PlannedItem(RICE.getId(), grams("150"))), "Comer devagar")))
                .activated();
        repository.save(USER, DiaryEntry.log(RICE, DATE, "Almoço", grams("100")));
        repository.save(USER, DiaryEntry.log(RICE, DATE, "Jantar", grams("100")));

        DiaryDay day = service(Optional.of(plan)).getDay(USER, DATE);

        assertThat(day.meals()).extracting(DiaryDay.Meal::notes).containsExactly("Comer devagar", null);
    }

    @Test
    void returnsAnEmptyDayWhenNothingWasEaten() {
        DiaryDay day = service(Optional.empty()).getDay(USER, DATE);

        assertThat(day.entries()).isEmpty();
        assertThat(day.total()).isEqualTo(Macros.ZERO);
    }

    @Test
    void takesTheTargetsFromThePlanThatIsActiveNow() {
        repository.save(USER, DiaryEntry.log(RICE, DATE, "Almoço", grams("100")));

        DiaryDay day = service(Optional.of(ACTIVE_PLAN)).getDay(USER, DATE);

        Macros targets = day.targets().orElseThrow();
        assertThat(targets.kcal()).isEqualByComparingTo("2000");
        assertThat(targets.protein()).isEqualByComparingTo("140");
        assertThat(targets.carbohydrate()).isEqualByComparingTo("200");
        assertThat(targets.fat()).isEqualByComparingTo("60");
        assertThat(day.differenceFromTargets().orElseThrow().kcal()).isEqualByComparingTo("-1872");
    }

    @Test
    void hasNoTargetsWhenNoPlanIsActive() {
        DiaryDay day = service(Optional.empty()).getDay(USER, DATE);

        assertThat(day.targets()).isEmpty();
        assertThat(day.differenceFromTargets()).isEmpty();
    }

    @Test
    void doesNotFillTheDayItReads() {
        service(Optional.of(ACTIVE_PLAN)).getDay(USER, DATE);

        assertThat(repository.findByDate(USER, DATE)).isEmpty();
    }

    @Test
    void offersTheAlternativesOfThePlanItemAtTheSamePlace() {
        DiaryEntry rice = DiaryEntry.fromPlan(RICE, DATE, "Almoço", grams("150"), 0, false);
        repository.save(USER, rice);

        DiaryDay day = service(Optional.of(PLAN_WITH_POTATO)).getDay(USER, DATE);

        List<Alternative> alternatives = day.alternativesOf(rice);
        assertThat(alternatives).extracting(Alternative::foodName).containsExactly("Batata");
        assertThat(alternatives.getFirst().quantity()).isEqualTo(grams("400"));
        assertThat(alternatives.getFirst().macros().kcal()).isEqualByComparingTo("208");
    }

    @Test
    void offersNoAlternativesWhenThePlanHasAnotherFoodAtThatPlace() {
        DiaryEntry potatoFromAnOlderPlan = DiaryEntry.fromPlan(POTATO, DATE, "Almoço", grams("400"), 0, false);
        repository.save(USER, potatoFromAnOlderPlan);

        DiaryDay day = service(Optional.of(PLAN_WITH_POTATO)).getDay(USER, DATE);

        assertThat(day.alternativesOf(potatoFromAnOlderPlan)).isEmpty();
    }

    @Test
    void looksUpNoFoodWhenThePlanHasNoAlternatives() {
        GetActivePlanUseCase getActivePlan = userId -> Optional.of(ACTIVE_PLAN);
        FindFoodsByIdsUseCase failIfCalled = (userId, ids) -> {
            throw new AssertionError("no food should be looked up");
        };

        DiaryDay day = new GetDiaryDayService(getActivePlan, failIfCalled, repository).getDay(USER, DATE);

        assertThat(day.planSlots()).isEmpty();
    }

    private GetDiaryDayService service(Optional<DietPlan> activePlan) {
        GetActivePlanUseCase getActivePlan = userId -> activePlan;
        FindFoodsByIdsUseCase findFoods = (userId, ids) -> Map.of(RICE.getId(), RICE, POTATO.getId(), POTATO);
        return new GetDiaryDayService(getActivePlan, findFoods, repository);
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
