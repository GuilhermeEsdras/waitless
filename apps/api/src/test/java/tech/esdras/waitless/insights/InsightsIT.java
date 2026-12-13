package tech.esdras.waitless.insights;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
import tools.jackson.databind.json.JsonMapper;

/**
 * Verifies the live Kafka -> Kafka Streams (insights) -> QueueInsights -> REST board pipeline
 * using real PostgreSQL and Kafka containers.
 */
@IntegrationTest
class InsightsIT {

    @Value("${local.server.port}")
    int port;

    @Autowired
    JsonMapper json;

    @Autowired
    QueueInsights queueInsights;

    @Test
    void streamsComputesWaitTimePaceAfterThreeServedTickets() throws Exception {
        var client = new TestBrowser(port, json);
        var created = client.post("/api/queues", Map.of("name", "Insights Express", "prefix", "I"));
        assertThat(created.status()).isEqualTo(201);
        String code = created.body().get("code").asString();
        String staffKey = created.body().get("staffKey").asString();
        UUID queueId = UUID.fromString(client.get("/api/queues/" + code + "/board")
                .body()
                .get("queueId")
                .asString());

        for (int i = 0; i < 3; i++) {
            assertThat(client.post(
                                    "/api/queues/" + code + "/tickets",
                                    Map.of("firstName", "Guest" + i),
                                    "Idempotency-Key",
                                    "ins-issue-" + UUID.randomUUID())
                            .status())
                    .isEqualTo(201);
            var called = client.post(
                    "/api/queues/" + code + "/call-next",
                    Map.of("desk", "Desk 1"),
                    "X-Staff-Key",
                    staffKey,
                    "Idempotency-Key",
                    "ins-call-" + UUID.randomUUID());
            assertThat(called.status()).isEqualTo(200);
            String number = called.body().get("number").asString();
            assertThat(client.post("/api/queues/" + code + "/tickets/" + number + "/serve", "", "X-Staff-Key", staffKey)
                            .status())
                    .isEqualTo(204);
        }

        await().atMost(Duration.ofSeconds(20)).untilAsserted(() -> {
            assertThat(queueInsights.averageServiceSeconds(queueId)).isPresent();
            var board = client.get("/api/queues/" + code + "/board");
            assertThat(board.status()).isEqualTo(200);
            assertThat(board.body().get("averageServiceSeconds").isNull()).isFalse();
            assertThat(board.body().get("averageServiceSeconds").asInt()).isGreaterThanOrEqualTo(1);
        });
    }
}
