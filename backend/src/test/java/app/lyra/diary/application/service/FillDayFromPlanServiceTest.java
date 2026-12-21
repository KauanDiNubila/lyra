package app.lyra.diary.application.service;

import app.lyra.diary.domain.DiaryDay;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.diary.domain.NoActivePlanException;
import app.lyra.diary.domain.Origin;
import app.lyra.food.application.port.in.FindFoodsByIdsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodNotFoundException;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.plan.application.port.in.GetActivePlanUseCase;
import app.lyra.plan.domain.DailyTargets;
import app.lyra.plan.domain.DietPlan;
import app.lyra.plan.domain.PlanPeriod;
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
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FillDayFromPlanServiceTest {

    private static final UserId USER = UserId.random();

    private static final LocalDate DATE = LocalDate.of(2026, 11, 19);
    private static final Food RICE = Food.custom("Arroz", grams("100"),
            new Nutrients(new BigDecimal("128.2585"), new BigDecimal("2.5208"), new BigDecimal("28.0598"),
                    new BigDecimal("0.227"), null, null));
    private static final Food CHICKEN = Food.custom("Frango", grams("100"),
            new Nutrients(new BigDecimal("159"), new BigDecimal("32"), BigDecimal.ZERO, new BigDecimal("2.5"), null, null));
    private static final DietPlan PLAN = DietPlan.create("Cutting",
            new DailyTargets(new BigDecimal("2000"), new BigDecimal("140"), new BigDecimal("200"), new BigDecimal("60")),
            List.of(
                    new PlannedMeal("Almoço", null, List.of(item(RICE, "150"), item(CHICKEN, "100")), null),
                    new PlannedMeal("Jantar", null, List.of(item(RICE, "100")), null)))
            .activated();

    private final InMemoryDiaryEntryRepository repository = new InMemoryDiaryEntryRepository();

    @Test
    void fillsAnEmptyDayWithOneEntryForEachItemOfThePlan() {
        DiaryDay day = service(Optional.of(PLAN)).fillDay(USER, DATE, false, false);

        assertThat(day.date()).isEqualTo(DATE);
        assertThat(day.entries()).extracting(DiaryEntry::getMealName).containsExactly("Almoço", "Almoço", "Jantar");
        assertThat(day.entries()).extracting(DiaryEntry::getFoodName).containsExactly("Arroz", "Frango", "Arroz");
        assertThat(day.entries()).extracting(entry -> entry.getQuantity().amount())
                .usingComparatorForType(BigDecimal::compareTo, BigDecimal.class)
                .containsExactly(new BigDecimal("150"), new BigDecimal("100"), new BigDecimal("100"));
        assertThat(day.entries()).extracting(entry -> entry.getPlanned().orElseThrow().slot()).containsExactly(0, 1, 2);
        assertThat(day.entries()).extracting(DiaryEntry::origin).containsOnly(Origin.PLANNED);
        assertThat(repository.findByDate(USER, DATE)).isEqualTo(day.entries());
    }

    @Test
    void fillsADayInsideThePeriodWhenAskedToFillOnlyInThePeriod() {
        DietPlan week = PLAN.withPeriod(new PlanPeriod(DATE.minusDays(3), DATE));

        DiaryDay day = service(Optional.of(week)).fillDay(USER, DATE, false, true);

        assertThat(day.entries()).hasSize(3);
    }

    @Test
    void leavesADayOutsideThePeriodEmptyWhenAskedToFillOnlyInThePeriod() {
        DietPlan week = PLAN.withPeriod(new PlanPeriod(DATE.minusDays(3), DATE.minusDays(1)));

        DiaryDay day = service(Optional.of(week)).fillDay(USER, DATE, false, true);

        assertThat(day.entries()).isEmpty();
        assertThat(repository.findByDate(USER, DATE)).isEmpty();
    }

    @Test
    void aPlanWithoutAPeriodFillsNoDayWhenAskedToFillOnlyInThePeriod() {
        DiaryDay day = service(Optional.of(PLAN)).fillDay(USER, DATE, false, true);

        assertThat(day.entries()).isEmpty();
    }

    @Test
    void returnsTheDayWithTheTargetsOfThePlanAndNoDifferenceFromIt() {
        DiaryDay day = service(Optional.of(PLAN)).fillDay(USER, DATE, false, false);

        assertThat(day.targets().orElseThrow().kcal()).isEqualByComparingTo("2000");
        assertThat(day.differenceFromPlan().kcal()).isEqualByComparingTo("0");
        assertThat(day.plannedTotal()).isEqualTo(day.total());
    }

    @Test
    void copiesTheFoodAndTheMacrosThatWerePlanned() {
        DiaryEntry rice = service(Optional.of(PLAN)).fillDay(USER, DATE, false, false).entries().get(0);

        assertThat(rice.getFoodId()).isEqualTo(RICE.getId());
        assertThat(rice.getNutrients()).isEqualTo(RICE.getNutrients());
        assertThat(rice.getPlanned().orElseThrow().foodId()).isEqualTo(RICE.getId());
        assertThat(rice.getPlanned().orElseThrow().macros().kcal()).isEqualByComparingTo("192.38775");
        assertThat(rice.getPlanned().orElseThrow().macros()).isEqualTo(rice.macros());
    }

    @Test
    void leavesADayThatAlreadyHasEntriesAsItIs() {
        DiaryEntry extra = DiaryEntry.log(CHICKEN, DATE, "Lanche", grams("50"));
        repository.save(USER, extra);

        DiaryDay day = service(Optional.of(PLAN)).fillDay(USER, DATE, false, false);

        assertThat(day.entries()).containsExactly(extra);
        assertThat(repository.findByDate(USER, DATE)).containsExactly(extra);
    }

    @Test
    void fillingTwiceDoesNotDuplicateTheEntries() {
        FillDayFromPlanService service = service(Optional.of(PLAN));

        DiaryDay first = service.fillDay(USER, DATE, false, false);
        DiaryDay second = service.fillDay(USER, DATE, false, false);

        assertThat(second.entries()).isEqualTo(first.entries());
        assertThat(repository.findByDate(USER, DATE)).hasSize(3);
    }

    @Test
    void createsTheEntriesNotEatenUnlessTheFillSaysTheyWere() {
        assertThat(service(Optional.of(PLAN)).fillDay(USER, DATE, false, false).entries())
                .extracting(DiaryEntry::isEaten).containsOnly(false);
        assertThat(service(Optional.of(PLAN)).fillDay(USER, DATE.minusDays(1), true, false).entries())
                .extracting(DiaryEntry::isEaten).containsOnly(true);
    }

    @Test
    void fillsOnlyTheDateThatWasAsked() {
        service(Optional.of(PLAN)).fillDay(USER, DATE, false, false);

        assertThat(repository.findByDate(USER, DATE.plusDays(1))).isEmpty();
        assertThat(repository.findByDate(USER, DATE.minusDays(1))).isEmpty();
    }

    @Test
    void failsWhenThereIsNoActivePlanAndSavesNothing() {
        FillDayFromPlanService service = service(Optional.empty());

        assertThatThrownBy(() -> service.fillDay(USER, DATE, false, false))
                .isInstanceOf(NoActivePlanException.class)
                .hasMessage("There is no active plan to fill the day");
        assertThat(repository.findByDate(USER, DATE)).isEmpty();
    }

    @Test
    void failsWithoutAnActivePlanEvenWhenTheDayIsAlreadyFilled() {
        repository.save(USER, DiaryEntry.log(CHICKEN, DATE, "Lanche", grams("50")));
        FillDayFromPlanService service = service(Optional.empty());

        assertThatThrownBy(() -> service.fillDay(USER, DATE, false, false)).isInstanceOf(NoActivePlanException.class);
    }

    @Test
    void savesNothingWhenAFoodOfThePlanIsMissing() {
        FindFoodsByIdsUseCase missingFood = (userId, ids) -> {
            throw new FoodNotFoundException(CHICKEN.getId());
        };
        GetActivePlanUseCase activePlan = userId -> Optional.of(PLAN);
        FillDayFromPlanService service = new FillDayFromPlanService(activePlan, missingFood,
                new GetDiaryDayService(activePlan, missingFood, repository), repository);

        assertThatThrownBy(() -> service.fillDay(USER, DATE, false, false)).isInstanceOf(FoodNotFoundException.class);
        assertThat(repository.findByDate(USER, DATE)).isEmpty();
    }

    @Test
    void copiesTheMeasureOfThePlannedItemToTheEntryAndToWhatWasPlanned() {
        Measure spoon = new Measure("colher de sopa", "colheres de sopa", new BigDecimal("25"));
        DietPlan inSpoons = DietPlan.create("Cutting", PLAN.getTargets(),
                List.of(new PlannedMeal("Almoço", null, List.of(new PlannedItem(RICE.getId(), grams("75"), spoon, List.of()),
                        item(CHICKEN, "100")), null))).activated();

        DiaryDay day = service(Optional.of(inSpoons)).fillDay(USER, DATE, false, false);

        assertThat(day.entries().get(0).getMeasure()).isEqualTo(spoon);
        assertThat(day.entries().get(0).getPlanned().orElseThrow().measure()).isEqualTo(spoon);
        assertThat(day.entries().get(1).getMeasure()).isNull();
    }

    private FillDayFromPlanService service(Optional<DietPlan> activePlan) {
        GetActivePlanUseCase getActivePlan = userId -> activePlan;
        FindFoodsByIdsUseCase findFoods = (userId, ids) -> Map.of(RICE.getId(), RICE, CHICKEN.getId(), CHICKEN);
        return new FillDayFromPlanService(getActivePlan, findFoods, new GetDiaryDayService(getActivePlan, findFoods, repository), repository);
    }

    private static PlannedItem item(Food food, String grams) {
        return new PlannedItem(food.getId(), grams(grams));
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
