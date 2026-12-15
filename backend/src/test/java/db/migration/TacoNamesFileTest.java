package db.migration;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class TacoNamesFileTest {

    @Test
    void everyRenamedFoodExistsInTheTacoData() {
        List<String> numbers = R__Sync_taco_names.names().stream().map(R__Sync_taco_names.TacoName::number).toList();

        assertThat(numbers).containsAll(R__Sync_taco_names.shownNames().keySet());
    }

    @Test
    void noTwoFoodsAreShownWithTheSameName() {
        List<String> shown = R__Sync_taco_names.names().stream().map(name -> name.shown().toLowerCase()).toList();

        assertThat(shown).doesNotHaveDuplicates();
    }

    @Test
    void everyNameFitsTheColumnsOfTheFoodTable() {
        assertThat(R__Sync_taco_names.names()).allSatisfy(name -> {
            assertThat(name.shown()).isNotBlank().hasSizeLessThanOrEqualTo(200);
            assertThat(name.searchName()).hasSizeLessThanOrEqualTo(200);
        });
    }

    @Test
    void theSearchKeepsTheNameOfTheTableForARenamedFood() {
        Map<String, String> shown = R__Sync_taco_names.shownNames();

        assertThat(new R__Sync_taco_names.TacoName("52", "Pão, trigo, forma, integral", shown.get("52")).searchName())
                .isEqualTo("pao de forma integral pao, trigo, forma, integral");
    }
}
