package db.migration;

import app.lyra.food.domain.Nutrients;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CatalogFilesTest {

    private static final Path CATALOG_DIRECTORY = Path.of("src/main/resources/db/catalog");
    private static final BigDecimal FOUR = new BigDecimal("4");
    private static final BigDecimal NINE = new BigDecimal("9");
    private static final BigDecimal MAX_KCAL_DIFFERENCE = new BigDecimal("0.20");
    private static final R__Sync_catalog_foods.CatalogFile TEST_FILE = new R__Sync_catalog_foods.CatalogFile("test.tsv", "bk-");

    @Test
    void everyFileOfTheCatalogDirectoryIsLoaded() throws IOException {
        try (Stream<Path> files = Files.list(CATALOG_DIRECTORY)) {
            List<String> names = files.map(file -> file.getFileName().toString()).toList();

            assertThat(names).containsExactlyInAnyOrderElementsOf(
                    R__Sync_catalog_foods.FILES.stream().map(R__Sync_catalog_foods.CatalogFile::name).toList());
        }
    }

    @Test
    void everySlugIsUnique() {
        List<String> slugs = R__Sync_catalog_foods.rows().stream().map(R__Sync_catalog_foods.CatalogRow::slug).toList();

        assertThat(slugs).doesNotHaveDuplicates();
    }

    @Test
    void theCaloriesOfEveryRowAgreeWithItsMacros() {
        List<String> farFromTheMacros = R__Sync_catalog_foods.rows().stream()
                .filter(row -> !agreesWithTheMacros(row.food().getNutrients()))
                .map(R__Sync_catalog_foods.CatalogRow::slug)
                .toList();

        assertThat(farFromTheMacros).isEmpty();
    }

    @Test
    void readsARowOfTheCatalog() {
        R__Sync_catalog_foods.CatalogRow row = R__Sync_catalog_foods.parse(TEST_FILE,
                "bk-whopper\tWhopper (Burger King)\t1\tPORTION\t600\t30\t50\t30\t3\t\tfalse\thttps://example.com\t2026-12-07");

        assertThat(row.slug()).isEqualTo("bk-whopper");
        assertThat(row.food().getReference()).isEqualTo("bk-whopper");
        assertThat(row.food().getId()).isEqualTo(R__Sync_catalog_foods.idOf("bk-whopper"));
        assertThat(row.food().getNutrients().fiber()).isEqualByComparingTo("3");
        assertThat(row.food().getNutrients().sodium()).isNull();
        assertThat(row.discontinued()).isFalse();
    }

    @Test
    void refusesARowThatDoesNotFollowTheFormat() {
        assertThatThrownBy(() -> R__Sync_catalog_foods.parse(TEST_FILE, "bk-whopper\tWhopper"))
                .hasMessageContaining("Expected 13 columns");
        assertThatThrownBy(() -> R__Sync_catalog_foods.parse(TEST_FILE,
                "mcd-big-mac\tBig Mac\t1\tPORTION\t500\t25\t40\t25\t\t\tfalse\thttps://example.com\t2026-12-07"))
                .hasMessageContaining("start with bk-");
        assertThatThrownBy(() -> R__Sync_catalog_foods.parse(TEST_FILE, "bk-" + "a".repeat(40)
                + "\tWhopper\t1\tPORTION\t600\t30\t50\t30\t\t\tfalse\thttps://example.com\t2026-12-07"))
                .hasMessageContaining("at most 42 characters");
        assertThatThrownBy(() -> R__Sync_catalog_foods.parse(TEST_FILE,
                "bk-whopper\tWhopper\t1\tPORTION\t600\t30\t50\t30\t\t\tsim\thttps://example.com\t2026-12-07"))
                .hasMessageContaining("must be true or false");
        assertThatThrownBy(() -> R__Sync_catalog_foods.parse(TEST_FILE,
                "bk-whopper\tWhopper\t1\tPORTION\t600\t30\t50\t30\t\t\tfalse\tbk.com.br\t2026-12-07"))
                .hasMessageContaining("https link");
    }

    private static boolean agreesWithTheMacros(Nutrients nutrients) {
        BigDecimal fromMacros = nutrients.protein().add(nutrients.carbohydrate()).multiply(FOUR)
                .add(nutrients.fat().multiply(NINE));
        BigDecimal allowed = nutrients.kcal().max(fromMacros).multiply(MAX_KCAL_DIFFERENCE);
        return nutrients.kcal().subtract(fromMacros).abs().compareTo(allowed.max(new BigDecimal("15"))) <= 0;
    }
}
