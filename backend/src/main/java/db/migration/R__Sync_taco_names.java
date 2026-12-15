package db.migration;

import app.lyra.food.domain.SearchText;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.zip.CRC32;

public class R__Sync_taco_names extends BaseJavaMigration {

    public record TacoName(String number, String official, String shown) {

        String searchName() {
            String both = shown.equals(official) ? shown : shown + " " + official;
            return SearchText.normalize(both);
        }
    }

    private static final String FOODS = "/db/taco/taco-foods.tsv";
    private static final String NAMES = "/db/taco/taco-names.tsv";
    private static final String UPDATE = "update food set name = ?, search_name = ? where source_reference = ?";
    private static final String RENAME_EATEN = """
            update diary_entry e set food_name = f.name from food f where f.id = e.food_id and f.source = 'TACO'
            """;
    private static final String RENAME_PLANNED = """
            update diary_entry e set planned_food_name = f.name from food f
            where f.id = e.planned_food_id and f.source = 'TACO'
            """;

    @Override
    public Integer getChecksum() {
        CRC32 checksum = new CRC32();
        checksum.update(String.join("\n", read(NAMES)).getBytes(StandardCharsets.UTF_8));
        return (int) checksum.getValue();
    }

    @Override
    public void migrate(Context context) throws Exception {
        Connection connection = context.getConnection();
        renameFoods(connection, names());
        try (Statement statement = connection.createStatement()) {
            statement.executeUpdate(RENAME_EATEN);
            statement.executeUpdate(RENAME_PLANNED);
        }
    }

    private static void renameFoods(Connection connection, List<TacoName> names) throws SQLException {
        try (PreparedStatement update = connection.prepareStatement(UPDATE)) {
            for (TacoName name : names) {
                update.setString(1, name.shown());
                update.setString(2, name.searchName());
                update.setString(3, "taco:" + name.number());
                if (update.executeUpdate() != 1) {
                    throw new IllegalStateException("There is no TACO food with the number " + name.number());
                }
            }
        }
    }

    public static List<TacoName> names() {
        Map<String, String> shown = shownNames();
        List<TacoName> names = read(FOODS).stream()
                .skip(1)
                .map(line -> line.split("\t", -1))
                .map(cells -> new TacoName(cells[0], cells[1], shown.getOrDefault(cells[0], cells[1])))
                .toList();
        requireKnownNumbers(shown.keySet(), names);
        return names;
    }

    private static void requireKnownNumbers(Set<String> renamed, List<TacoName> names) {
        Set<String> known = names.stream().map(TacoName::number).collect(Collectors.toSet());
        if (!known.containsAll(renamed)) {
            throw new IllegalStateException("The names file has a number that is not in the TACO data");
        }
    }

    static Map<String, String> shownNames() {
        return read(NAMES).stream()
                .skip(1)
                .map(line -> line.split("\t", -1))
                .collect(Collectors.toMap(cells -> cells[0], cells -> cells[1]));
    }

    private static List<String> read(String resource) {
        try (InputStream input = R__Sync_taco_names.class.getResourceAsStream(resource)) {
            if (input == null) {
                throw new IllegalStateException("TACO data not found at " + resource);
            }
            return new String(input.readAllBytes(), StandardCharsets.UTF_8).lines().toList();
        } catch (IOException exception) {
            throw new IllegalStateException("Could not read " + resource, exception);
        }
    }
}
