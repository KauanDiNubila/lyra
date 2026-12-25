package app.lyra;

import org.flywaydb.core.api.configuration.Configuration;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;
import org.springframework.jdbc.datasource.DataSourceUtils;

import javax.sql.DataSource;
import java.sql.Connection;

public final class TestMigrations {

    private TestMigrations() {
    }

    public static void run(BaseJavaMigration migration, DataSource dataSource) throws Exception {
        Connection connection = DataSourceUtils.getConnection(dataSource);
        migration.migrate(new Context() {
            @Override
            public Configuration getConfiguration() {
                return null;
            }

            @Override
            public Connection getConnection() {
                return connection;
            }
        });
    }
}
