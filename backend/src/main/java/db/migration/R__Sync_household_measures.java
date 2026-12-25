package db.migration;

import app.lyra.food.domain.Measure;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.zip.CRC32;

public class R__Sync_household_measures extends BaseJavaMigration {

    public record MeasureRow(String foodReference, Measure measure, String sourceUrl, LocalDate checkedOn) {

        UUID foodId() {
            return UUID.nameUUIDFromBytes(foodReference.getBytes(StandardCharsets.UTF_8));
        }

        UUID id() {
            String key = "measure:" + foodReference + ":" + measure.name().toLowerCase(Locale.ROOT);
            return UUID.nameUUIDFromBytes(key.getBytes(StandardCharsets.UTF_8));
        }
    }

    static final String FILE = "/db/measures/household-measures.tsv";
    static final String HEADER = String.join("\t", "food_reference", "name", "plural_name", "amount", "source_url", "checked_on");

    private static final int COLUMNS = 6;
    private static final String UPSERT = """
            insert into household_measure (id, food_id, name, plural_name, amount, source_url, checked_on)
            select ?, f.id, ?, ?, ?, ?, ? from food f where f.id = ? and f.reference_unit <> 'PORTION'
            on conflict (id) do update set
                name = excluded.name,
                plural_name = excluded.plural_name,
                amount = excluded.amount,
                source_url = excluded.source_url,
                checked_on = excluded.checked_on
            """;
    private static final String DELETE_MISSING = """
            delete from household_measure
            where user_id is null and not (id = any (?))
                and food_id in (select id from food where source in ('TACO', 'CATALOG'))
            """;

    @Override
    public Integer getChecksum() {
        CRC32 checksum = new CRC32();
        checksum.update(String.join("\n", read().lines().toList()).getBytes(StandardCharsets.UTF_8));
        return (int) checksum.getValue();
    }

    @Override
    public void migrate(Context context) throws Exception {
        Connection connection = context.getConnection();
        List<MeasureRow> rows = rows();
        try (PreparedStatement delete = connection.prepareStatement(DELETE_MISSING)) {
            delete.setArray(1, connection.createArrayOf("uuid", rows.stream().map(MeasureRow::id).toArray()));
            delete.executeUpdate();
        }
        try (PreparedStatement upsert = connection.prepareStatement(UPSERT)) {
            for (MeasureRow row : rows) {
                bind(upsert, row);
                if (upsert.executeUpdate() != 1) {
                    throw new IllegalStateException("Food " + row.foodReference() + " of the measure " + row.measure().name()
                            + " does not exist or is measured in portions");
                }
            }
        }
    }

    public static List<MeasureRow> rows() {
        List<String> lines = read().lines().toList();
        if (lines.isEmpty() || !lines.getFirst().equals(HEADER)) {
            throw new IllegalStateException("Measures file " + FILE + " must start with the header " + HEADER);
        }
        return lines.stream().skip(1).map(R__Sync_household_measures::parse).toList();
    }

    static MeasureRow parse(String line) {
        String[] cells = line.split("\t", -1);
        if (cells.length != COLUMNS) {
            throw new IllegalStateException("Expected " + COLUMNS + " columns in " + FILE + ": " + line);
        }
        if (!cells[0].matches("(taco:[0-9]+|catalog:[a-z0-9-]+)")) {
            throw new IllegalStateException("Food reference " + cells[0] + " must be taco:<number> or catalog:<slug>");
        }
        if (!cells[4].startsWith("https://")) {
            throw new IllegalStateException("source_url of " + cells[0] + " must be an https link, not " + cells[4]);
        }
        Measure measure = new Measure(cells[1], cells[2], new BigDecimal(cells[3]));
        return new MeasureRow(cells[0], measure, cells[4], LocalDate.parse(cells[5]));
    }

    private static String read() {
        try (InputStream input = R__Sync_household_measures.class.getResourceAsStream(FILE)) {
            if (input == null) {
                throw new IllegalStateException("Measures file not found: " + FILE);
            }
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException exception) {
            throw new IllegalStateException("Could not read the measures file " + FILE, exception);
        }
    }

    private static void bind(PreparedStatement upsert, MeasureRow row) throws Exception {
        upsert.setObject(1, row.id());
        upsert.setString(2, row.measure().name());
        upsert.setString(3, row.measure().pluralName());
        upsert.setBigDecimal(4, row.measure().amount());
        upsert.setString(5, row.sourceUrl());
        upsert.setDate(6, Date.valueOf(row.checkedOn()));
        upsert.setObject(7, row.foodId());
    }
}
