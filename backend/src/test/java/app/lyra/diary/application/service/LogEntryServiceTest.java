package app.lyra.diary.application.service;

import app.lyra.diary.application.port.in.LogEntryUseCase.LogEntryCommand;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.food.application.port.in.FindFoodUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.food.domain.Measure;
import app.lyra.food.domain.FoodNotFoundException;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import java.util.Map;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LogEntryServiceTest {

    private static final UserId USER = UserId.random();

    private static final LocalDate DATE = LocalDate.of(2026, 11, 19);
    private static final Food RICE = Food.custom("Arroz", grams("100"),
            new Nutrients(new BigDecimal("128.2585"), new BigDecimal("2.5208"), new BigDecimal("28.0598"),
                    new BigDecimal("0.227"), null, null));

    private static final Measure SPOON = new Measure("colher de sopa", "colheres de sopa", new BigDecimal("25"));
    private static final FindMeasuresUseCase RICE_SPOON = (userId, ids) -> Map.of(RICE.getId(), List.of(
            new HouseholdMeasure(UUID.randomUUID(), RICE.getId(), SPOON, false)));

    private final InMemoryDiaryEntryRepository repository = new InMemoryDiaryEntryRepository();

    @Test
    void savesAnEntryWithACopyOfTheFood() {
        LogEntryService service = new LogEntryService((userId, id) -> RICE, RICE_SPOON, repository);

        DiaryEntry entry = service.log(USER, new LogEntryCommand(DATE, "Almoço", RICE.getId(), grams("150"), null));

        assertThat(entry.getFoodId()).isEqualTo(RICE.getId());
        assertThat(entry.getFoodName()).isEqualTo("Arroz");
        assertThat(entry.getQuantity()).isEqualTo(grams("150"));
        assertThat(repository.findById(USER, entry.getId())).contains(entry);
    }

    @Test
    void savesTheStoredMeasureChosenByName() {
        LogEntryService service = new LogEntryService((userId, id) -> RICE, RICE_SPOON, repository);

        DiaryEntry entry = service.log(USER, new LogEntryCommand(DATE, "Almoço", RICE.getId(), grams("50"), new Measure("Colher de Sopa", "colheres", new BigDecimal("25"))));

        assertThat(entry.getMeasure()).isEqualTo(new Measure("colher de sopa", "colheres de sopa", new BigDecimal("25")));
        assertThat(repository.findById(USER, entry.getId()).orElseThrow().getMeasure()).isEqualTo(entry.getMeasure());
    }

    @Test
    void countsTheQuantityInWholesAndHalvesOfTheMeasure() {
        LogEntryService service = new LogEntryService((userId, id) -> RICE, RICE_SPOON, repository);

        DiaryEntry entry = service.log(USER, new LogEntryCommand(DATE, "Almoço", RICE.getId(), grams("55"), SPOON));

        assertThat(entry.getQuantity().amount()).isEqualByComparingTo("50");
    }

    @Test
    void savesNothingWhenTheFoodHasNoMeasureWithThatName() {
        LogEntryService service = new LogEntryService((userId, id) -> RICE, RICE_SPOON, repository);
        LogEntryCommand command = new LogEntryCommand(DATE, "Almoço", RICE.getId(), grams("50"), new Measure("fatia", "fatias", new BigDecimal("25")));

        assertThatThrownBy(() -> service.log(USER, command))
                .isInstanceOf(InvalidInputException.class)
                .hasMessage("Arroz has no measure named fatia");
        assertThat(repository.findByDate(USER, DATE)).isEmpty();
    }

    @Test
    void savesNothingWhenTheFoodDoesNotExist() {
        FindFoodUseCase unknownFood = (userId, id) -> {
            throw new FoodNotFoundException(id);
        };
        LogEntryService service = new LogEntryService(unknownFood, RICE_SPOON, repository);
        LogEntryCommand command = new LogEntryCommand(DATE, "Almoço", RICE.getId(), grams("150"), null);

        assertThatThrownBy(() -> service.log(USER, command)).isInstanceOf(FoodNotFoundException.class);
        assertThat(repository.findByDate(USER, DATE)).isEmpty();
    }

    @Test
    void savesNothingWhenTheUnitIsNotTheFoodUnit() {
        LogEntryService service = new LogEntryService((userId, id) -> RICE, RICE_SPOON, repository);
        Quantity milliliters = new Quantity(new BigDecimal("150"), MeasurementUnit.MILLILITER);
        LogEntryCommand command = new LogEntryCommand(DATE, "Almoço", RICE.getId(), milliliters, null);

        assertThatThrownBy(() -> service.log(USER, command)).isInstanceOf(InvalidInputException.class);
        assertThat(repository.findByDate(USER, DATE)).isEmpty();
    }

    private static Quantity grams(String amount) {
        return new Quantity(new BigDecimal(amount), MeasurementUnit.GRAM);
    }
}
