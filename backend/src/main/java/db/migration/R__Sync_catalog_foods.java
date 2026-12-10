package db.migration;

import app.lyra.food.domain.Food;
import app.lyra.food.domain.FoodSource;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.food.domain.Nutrients;
import app.lyra.food.domain.Quantity;
import app.lyra.food.domain.SearchText;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.zip.CRC32;

public class R__Sync_catalog_foods extends BaseJavaMigration {

    record CatalogFile(String name, String slugPrefix) {
    }

    public record CatalogRow(String slug, Food food, boolean discontinued, String sourceUrl, LocalDate checkedOn) {
    }

    static final List<CatalogFile> FILES = List.of(
            new CatalogFile("burger-king.tsv", "bk-"),
            new CatalogFile("mcdonalds.tsv", "mcd-"),
            new CatalogFile("coca-cola.tsv", "coca-"),
            new CatalogFile("ambev.tsv", "ambev-"));

    static final String HEADER = String.join("\t", "slug", "name", "reference_amount", "reference_unit", "kcal", "protein",
            "carbohydrate", "fat", "fiber", "sodium", "discontinued", "source_url", "checked_on");

    private static final String DIRECTORY = "/db/catalog/";
    private static final int COLUMNS = 13;
    private static final String REFERENCE_PREFIX = "catalog:";
    private static final int SOURCE_REFERENCE_LENGTH = 50;
    private static final int MAX_SLUG_LENGTH = SOURCE_REFERENCE_LENGTH - REFERENCE_PREFIX.length();
    private static final String UPSERT = """
            insert into food (id, name, search_name, source, source_reference, reference_amount, reference_unit,
                              kcal, protein, carbohydrate, fat, fiber, sodium, discontinued)
            values (?, ?, ?, 'CATALOG', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            on conflict (source_reference) do update set
                name = excluded.name,
                search_name = excluded.search_name,
                reference_amount = excluded.reference_amount,
                reference_unit = excluded.reference_unit,
                kcal = excluded.kcal,
                protein = excluded.protein,
                carbohydrate = excluded.carbohydrate,
                fat = excluded.fat,
                fiber = excluded.fiber,
                sodium = excluded.sodium,
                discontinued = excluded.discontinued
            """;
    private static final String DISCONTINUE_MISSING = """
            update food set discontinued = true
            where source = 'CATALOG' and not (source_reference = any (?))
            """;

    @Override
    public Integer getChecksum() {
        CRC32 checksum = new CRC32();
        for (CatalogFile file : FILES) {
            checksum.update(String.join("\n", read(file).lines().toList()).getBytes(StandardCharsets.UTF_8));
        }
        return (int) checksum.getValue();
    }

    @Override
    public void migrate(Context context) throws Exception {
        Connection connection = context.getConnection();
        List<CatalogRow> rows = rows();
        try (PreparedStatement upsert = connection.prepareStatement(UPSERT)) {
            for (CatalogRow row : rows) {
                bind(upsert, row);
                upsert.addBatch();
            }
            upsert.executeBatch();
        }
        try (PreparedStatement discontinue = connection.prepareStatement(DISCONTINUE_MISSING)) {
            Object[] references = rows.stream().map(row -> referenceOf(row.slug())).toArray();
            discontinue.setArray(1, connection.createArrayOf("varchar", references));
            discontinue.executeUpdate();
        }
    }

    public static List<CatalogRow> rows() {
        List<CatalogRow> rows = new ArrayList<>();
        for (CatalogFile file : FILES) {
            rows.addAll(rowsOf(file));
        }
        return rows;
    }

    static List<CatalogRow> rowsOf(CatalogFile file) {
        List<String> lines = read(file).lines().toList();
        if (lines.isEmpty() || !lines.getFirst().equals(HEADER)) {
            throw new IllegalStateException("Catalog file " + file.name() + " must start with the header " + HEADER);
        }
        return lines.stream().skip(1).map(line -> parse(file, line)).toList();
    }

    static UUID idOf(String slug) {
        return UUID.nameUUIDFromBytes(referenceOf(slug).getBytes(StandardCharsets.UTF_8));
    }

    private static String referenceOf(String slug) {
        return REFERENCE_PREFIX + slug;
    }

    static CatalogRow parse(CatalogFile file, String line) {
        String[] cells = line.split("\t", -1);
        if (cells.length != COLUMNS) {
            throw new IllegalStateException("Expected " + COLUMNS + " columns in " + file.name() + ": " + line);
        }
        String slug = cells[0];
        if (!slug.matches("[a-z0-9]+(-[a-z0-9]+)*") || !slug.startsWith(file.slugPrefix())) {
            throw new IllegalStateException("Slug " + slug + " in " + file.name() + " must be lowercase words joined by - "
                    + "and start with " + file.slugPrefix());
        }
        if (slug.length() > MAX_SLUG_LENGTH) {
            throw new IllegalStateException("Slug " + slug + " in " + file.name() + " must have at most "
                    + MAX_SLUG_LENGTH + " characters");
        }
        Quantity referenceAmount = new Quantity(new BigDecimal(cells[2]), MeasurementUnit.valueOf(cells[3]));
        Nutrients nutrients = new Nutrients(new BigDecimal(cells[4]), new BigDecimal(cells[5]), new BigDecimal(cells[6]),
                new BigDecimal(cells[7]), optional(cells[8]), optional(cells[9]));
        Food food = new Food(idOf(slug), cells[1], FoodSource.CATALOG, referenceAmount, nutrients, slug);
        return new CatalogRow(slug, food, flag(cells[10], slug), sourceUrl(cells[11], slug), LocalDate.parse(cells[12]));
    }

    private static BigDecimal optional(String cell) {
        return cell.isEmpty() ? null : new BigDecimal(cell);
    }

    private static boolean flag(String cell, String slug) {
        return switch (cell) {
            case "true" -> true;
            case "false" -> false;
            default -> throw new IllegalStateException("discontinued of " + slug + " must be true or false, not " + cell);
        };
    }

    private static String sourceUrl(String cell, String slug) {
        if (!cell.startsWith("https://")) {
            throw new IllegalStateException("source_url of " + slug + " must be an https link, not " + cell);
        }
        return cell;
    }

    private static String read(CatalogFile file) {
        try (InputStream input = R__Sync_catalog_foods.class.getResourceAsStream(DIRECTORY + file.name())) {
            if (input == null) {
                throw new IllegalStateException("Catalog file not found: " + DIRECTORY + file.name());
            }
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException exception) {
            throw new IllegalStateException("Could not read the catalog file " + file.name(), exception);
        }
    }

    private static void bind(PreparedStatement upsert, CatalogRow row) throws Exception {
        Food food = row.food();
        upsert.setObject(1, food.getId());
        upsert.setString(2, food.getName());
        upsert.setString(3, SearchText.normalize(food.getName()));
        upsert.setString(4, referenceOf(row.slug()));
        upsert.setBigDecimal(5, food.getReferenceAmount().amount());
        upsert.setString(6, food.getReferenceAmount().unit().name());
        upsert.setBigDecimal(7, food.getNutrients().kcal());
        upsert.setBigDecimal(8, food.getNutrients().protein());
        upsert.setBigDecimal(9, food.getNutrients().carbohydrate());
        upsert.setBigDecimal(10, food.getNutrients().fat());
        upsert.setBigDecimal(11, food.getNutrients().fiber());
        upsert.setBigDecimal(12, food.getNutrients().sodium());
        upsert.setBoolean(13, row.discontinued());
    }
}
