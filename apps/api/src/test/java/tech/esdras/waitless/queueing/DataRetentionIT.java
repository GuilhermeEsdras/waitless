package tech.esdras.waitless.queueing;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
import tech.esdras.waitless.queueing.application.DataRetention;
import tools.jackson.databind.json.JsonMapper;

/** Verifies LGPD/GDPR retention: customer first names are scrubbed 24 hours after close. */
@IntegrationTest
class DataRetentionIT {

    @Value("${local.server.port}")
    int port;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    DataRetention retention;

    @Test
    void retentionScrubsExpiredNamesAndOldIdempotencyKeysOnly() throws Exception {
        var staff = new TestBrowser(port, json);
        var created =
                staff.post("/api/queues", Map.of("name", "Retention check")).body();
        var code = created.get("code").asString();
        var key = created.get("staffKey").asString();

        // Ticket 1: closed 25 hours ago -> first_name must be scrubbed.
        var oldKey = UUID.randomUUID().toString();
        staff.post("/api/queues/" + code + "/tickets", Map.of("firstName", "Maria"), "Idempotency-Key", oldKey);
        staff.post(
                "/api/queues/" + code + "/call-next",
                "{}",
                "X-Staff-Key",
                key,
                "Idempotency-Key",
                UUID.randomUUID().toString());
        staff.post("/api/queues/" + code + "/tickets/A001/serve", "", "X-Staff-Key", key);
        jdbc.sql(
                        "update ticket set closed_at = now() - interval '25 hours' where label = 'A001' and queue_id = (select id from queue where public_code = :c)")
                .param("c", code)
                .update();
        jdbc.sql("update idempotency_key set created_at = now() - interval '8 days' where key = :k")
                .param("k", oldKey)
                .update();

        // Ticket 2: closed 2 hours ago -> first_name must stay.
        staff.post(
                "/api/queues/" + code + "/tickets",
                Map.of("firstName", "Joao"),
                "Idempotency-Key",
                UUID.randomUUID().toString());
        staff.post(
                "/api/queues/" + code + "/call-next",
                "{}",
                "X-Staff-Key",
                key,
                "Idempotency-Key",
                UUID.randomUUID().toString());
        staff.post("/api/queues/" + code + "/tickets/A002/serve", "", "X-Staff-Key", key);
        jdbc.sql(
                        "update ticket set closed_at = now() - interval '2 hours' where label = 'A002' and queue_id = (select id from queue where public_code = :c)")
                .param("c", code)
                .update();

        // Ticket 3: still waiting -> first_name must stay.
        staff.post(
                "/api/queues/" + code + "/tickets",
                Map.of("firstName", "Lucas"),
                "Idempotency-Key",
                UUID.randomUUID().toString());

        var result = retention.run();
        assertThat(result.namesScrubbed()).isGreaterThanOrEqualTo(1);
        assertThat(result.idempotencyKeysRemoved()).isGreaterThanOrEqualTo(1);

        var queueId = jdbc.sql("select id from queue where public_code = :c")
                .param("c", code)
                .query(UUID.class)
                .single();
        assertThat(jdbc.sql("select first_name from ticket where queue_id = :q and label = 'A001'")
                        .param("q", queueId)
                        .query(String.class)
                        .optional())
                .isEmpty();
        assertThat(jdbc.sql("select first_name from ticket where queue_id = :q and label = 'A002'")
                        .param("q", queueId)
                        .query(String.class)
                        .single())
                .isEqualTo("Joao");
        assertThat(jdbc.sql("select first_name from ticket where queue_id = :q and label = 'A003'")
                        .param("q", queueId)
                        .query(String.class)
                        .single())
                .isEqualTo("Lucas");
        assertThat(jdbc.sql("select count(*) from idempotency_key where key = :k")
                        .param("k", oldKey)
                        .query(Integer.class)
                        .single())
                .isZero();
    }
}
