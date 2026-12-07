package app.lyra;

import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import javax.sql.DataSource;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class IdleConnectionPoolTest {

    @Autowired
    private DataSource dataSource;

    @Test
    void letsAnIdleDatabaseSleep() {
        HikariDataSource pool = (HikariDataSource) dataSource;

        assertThat(pool.getMinimumIdle()).isZero();
        assertThat(pool.getIdleTimeout()).isEqualTo(60_000);
        assertThat(pool.getKeepaliveTime()).isZero();
    }
}
