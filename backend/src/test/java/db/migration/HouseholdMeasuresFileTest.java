package db.migration;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class HouseholdMeasuresFileTest {

    @Test
    void everyMeasureOfTheFileHasItsOwnId() {
        List<UUID> ids = R__Sync_household_measures.rows().stream().map(R__Sync_household_measures.MeasureRow::id).toList();

        assertThat(ids).isNotEmpty().doesNotHaveDuplicates();
    }

    @Test
    void theIdOfAMeasureIgnoresTheCaseOfItsName() {
        R__Sync_household_measures.MeasureRow lower = R__Sync_household_measures.parse(row("taco:52", "fatia"));
        R__Sync_household_measures.MeasureRow upper = R__Sync_household_measures.parse(row("taco:52", "Fatia"));

        assertThat(upper.id()).isEqualTo(lower.id());
        assertThat(lower.foodId()).isEqualTo(UUID.nameUUIDFromBytes("taco:52".getBytes()));
    }

    @Test
    void refusesARowThatDoesNotFollowTheFormat() {
        assertThatThrownBy(() -> R__Sync_household_measures.parse("taco:52\tfatia"))
                .hasMessageContaining("Expected 6 columns");
        assertThatThrownBy(() -> R__Sync_household_measures.parse(row("52", "fatia")))
                .hasMessageContaining("must be taco:<number> or catalog:<slug>");
        assertThatThrownBy(() -> R__Sync_household_measures.parse(
                "taco:52\tfatia\tfatias\t25\tibge.gov.br\t2026-12-07"))
                .hasMessageContaining("https link");
    }

    private static String row(String reference, String name) {
        return reference + "\t" + name + "\t" + name + "s\t25\thttps://example.com\t2026-12-07";
    }
}
