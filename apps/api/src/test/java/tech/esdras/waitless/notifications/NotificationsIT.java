package tech.esdras.waitless.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
import tech.esdras.waitless.contracts.events.v1.QueueEvent;
import tech.esdras.waitless.contracts.events.v1.TicketRecalled;
import tech.esdras.waitless.contracts.events.v1.TicketServed;
import tools.jackson.databind.json.JsonMapper;

/**
 * End-to-end Web Push notification delivery over Kafka: "3 away" and "you're up" alerts,
 * subscription cleanup on serve/410 Gone, retry topic recovery, and dead-letter handling.
 */
@IntegrationTest
class NotificationsIT {

    private static final HttpServer PUSH_SERVER;
    private static final int PUSH_PORT;
    private static final WebPushCrypto.VapidKeys VAPID = WebPushCrypto.generateVapidKeys();
    private static final Map<String, Queue<Integer>> PLANNED_STATUSES = new ConcurrentHashMap<>();
    private static final List<ReceivedPush> RECEIVED = new CopyOnWriteArrayList<>();

    record ReceivedPush(String path, String authorization, String encoding, byte[] body) {}

    static {
        try {
            PUSH_SERVER = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
            PUSH_PORT = PUSH_SERVER.getAddress().getPort();
            PUSH_SERVER.createContext("/push/", exchange -> {
                var path = exchange.getRequestURI().getPath();
                var body = exchange.getRequestBody().readAllBytes();
                RECEIVED.add(new ReceivedPush(
                        path,
                        exchange.getRequestHeaders().getFirst("Authorization"),
                        exchange.getRequestHeaders().getFirst("Content-Encoding"),
                        body));
                var planned = PLANNED_STATUSES.get(path);
                int status = planned != null && !planned.isEmpty() ? planned.poll() : 201;
                exchange.sendResponseHeaders(status, -1);
                exchange.close();
            });
            PUSH_SERVER.start();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void pushProperties(DynamicPropertyRegistry registry) {
        registry.add("waitless.push.public-key", VAPID::publicKey);
        registry.add("waitless.push.private-key", VAPID::privateKey);
        registry.add("waitless.push.subject", () -> "mailto:test@esdras.tech");
        registry.add("waitless.notifications.retry-attempts", () -> "3");
        registry.add("waitless.notifications.retry-delay-ms", () -> "250");
        registry.add("spring.kafka.streams.auto-startup", () -> "false");
        registry.add("spring.kafka.consumer.auto-offset-reset", () -> "earliest");
    }

    @AfterAll
    static void stopServer() {
        PUSH_SERVER.stop(0);
    }

    @Value("${local.server.port}")
    int port;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    NotificationService notifications;

    @Autowired
    NotificationConsumer consumer;

    @BeforeEach
    void resetPushServer() {
        PLANNED_STATUSES.clear();
        RECEIVED.clear();
    }

    @Test
    void deliversNearTurnAndCalledPushesAndCleansUpOnServe() throws Exception {
        var client = new TestBrowser(port, json);
        var config = client.get("/api/push/config");
        assertThat(config.status()).isEqualTo(200);
        assertThat(config.body().get("enabled").asBoolean()).isTrue();
        assertThat(config.body().get("publicKey").asString()).isEqualTo(VAPID.publicKey());

        var created = client.post("/api/queues", Map.of("name", "Push Barbershop", "prefix", "A"))
                .body();
        var code = created.get("code").asString();
        var staffKey = created.get("staffKey").asString();

        var tokens = new CopyOnWriteArrayList<String>();
        for (int i = 0; i < 5; i++) {
            var ticket = client.post(
                            "/api/queues/" + code + "/tickets",
                            "{}",
                            "Idempotency-Key",
                            UUID.randomUUID().toString())
                    .body();
            tokens.add(ticket.get("token").asString());
        }

        // Subscribe A001 (called test) and A005 (becomes 3 away when A001 is called!).
        subscribe(client, tokens.get(0), "/push/a001", "en");
        subscribe(client, tokens.get(4), "/push/a005", "pt-BR");

        // Calling A001 leaves A002, A003, A004 ahead of A005 -> A005 is 3 away!
        client.post(
                "/api/queues/" + code + "/call-next",
                Map.of("desk", "Chair 1"),
                "X-Staff-Key",
                staffKey,
                "Idempotency-Key",
                UUID.randomUUID().toString());

        await().atMost(Duration.ofSeconds(15)).untilAsserted(() -> {
            assertThat(RECEIVED).extracting(ReceivedPush::path).contains("/push/a001", "/push/a005");
        });

        var first = RECEIVED.stream()
                .filter(p -> p.path().equals("/push/a001"))
                .findFirst()
                .orElseThrow();
        assertThat(first.authorization()).startsWith("vapid t=").contains(", k=" + VAPID.publicKey());
        assertThat(first.encoding()).isEqualTo("aes128gcm");
        assertThat(first.body().length).isGreaterThan(86);

        // Serving A001 deletes its push subscription immediately.
        client.post("/api/queues/" + code + "/tickets/A001/serve", "", "X-Staff-Key", staffKey);
        await().atMost(Duration.ofSeconds(15)).untilAsserted(() -> {
            int remaining = jdbc.sql(
                            "select count(*) from notifications.push_subscription where queue_code = :c and ticket_number = 'A001'")
                    .param("c", code)
                    .query(Integer.class)
                    .single();
            assertThat(remaining).isZero();
        });
    }

    @Test
    void deletesSubscriptionOn410GoneAndRetriesTransientFailuresToDlt() throws Exception {
        var client = new TestBrowser(port, json);
        var created = client.post("/api/queues", Map.of("name", "Retry Queue", "prefix", "R"))
                .body();
        var code = created.get("code").asString();
        var staffKey = created.get("staffKey").asString();

        var t1 = client.post(
                        "/api/queues/" + code + "/tickets",
                        "{}",
                        "Idempotency-Key",
                        UUID.randomUUID().toString())
                .body()
                .get("token")
                .asString();
        var t2 = client.post(
                        "/api/queues/" + code + "/tickets",
                        "{}",
                        "Idempotency-Key",
                        UUID.randomUUID().toString())
                .body()
                .get("token")
                .asString();
        var t3 = client.post(
                        "/api/queues/" + code + "/tickets",
                        "{}",
                        "Idempotency-Key",
                        UUID.randomUUID().toString())
                .body()
                .get("token")
                .asString();

        // 1. 410 Gone immediately removes the subscription without retries.
        PLANNED_STATUSES.put("/push/gone", new ConcurrentLinkedQueue<>(List.of(410)));
        subscribe(client, t1, "/push/gone", "en");
        client.post(
                "/api/queues/" + code + "/call-next",
                "{}",
                "X-Staff-Key",
                staffKey,
                "Idempotency-Key",
                UUID.randomUUID().toString());
        await().atMost(Duration.ofSeconds(15)).untilAsserted(() -> {
            int count = jdbc.sql(
                            "select count(*) from notifications.push_subscription where endpoint like '%/push/gone'")
                    .query(Integer.class)
                    .single();
            assertThat(count).isZero();
        });

        // 2. Transient 503 recovers on the Kafka retry topic.
        PLANNED_STATUSES.put("/push/retry-ok", new ConcurrentLinkedQueue<>(List.of(503, 201)));
        subscribe(client, t2, "/push/retry-ok", "en");
        client.post(
                "/api/queues/" + code + "/call-next",
                "{}",
                "X-Staff-Key",
                staffKey,
                "Idempotency-Key",
                UUID.randomUUID().toString());
        await().atMost(Duration.ofSeconds(20)).untilAsserted(() -> {
            long attempts = RECEIVED.stream()
                    .filter(p -> p.path().equals("/push/retry-ok"))
                    .count();
            assertThat(attempts).isEqualTo(2);
            var notified = jdbc.sql(
                            "select notified_called_at from notifications.push_subscription where endpoint like '%/push/retry-ok'")
                    .query(java.sql.Timestamp.class)
                    .optional();
            assertThat(notified).isPresent();
        });

        // 3. Persistent 503 exhausts retries and lands in the DLT handler.
        int dltBefore = consumer.getDltCount().get();
        PLANNED_STATUSES.put("/push/dlt", new ConcurrentLinkedQueue<>(List.of(503, 503, 503, 503)));
        subscribe(client, t3, "/push/dlt", "en");
        client.post(
                "/api/queues/" + code + "/call-next",
                "{}",
                "X-Staff-Key",
                staffKey,
                "Idempotency-Key",
                UUID.randomUUID().toString());
        await().atMost(Duration.ofSeconds(25)).untilAsserted(() -> {
            assertThat(consumer.getDltCount().get()).isGreaterThan(dltBefore);
        });

        // 4. Retention purges subscriptions older than 24h while keeping recent ones.
        jdbc.sql(
                        "update notifications.push_subscription set created_at = now() - interval '25 hours' where endpoint like '%/push/dlt'")
                .update();
        assertThat(notifications.purgeStaleSubscriptions()).isGreaterThanOrEqualTo(1);
    }

    @Test
    void aCallThatArrivesAfterALaterEventStillNotifiesAndARepeatDoesNot() throws Exception {
        var client = new TestBrowser(port, json);
        var created = client.post("/api/queues", Map.of("name", "Swapped Queue", "prefix", "S"))
                .body();
        var code = created.get("code").asString();
        var queueId = UUID.fromString(created.get("queueId").asString());
        var token = client.post(
                        "/api/queues/" + code + "/tickets",
                        "{}",
                        "Idempotency-Key",
                        UUID.randomUUID().toString())
                .body()
                .get("token")
                .asString();
        subscribe(client, token, "/push/late", "en");

        // Two desks act at once: sequence 1001 reaches Kafka before 1000.
        notifications.handle(event(queueId, 1001, new TicketServed("S099")), false);
        var late = event(queueId, 1000, new TicketRecalled("S001", "Desk 1"));
        notifications.handle(late, false);
        notifications.handle(late, false);

        assertThat(RECEIVED).extracting(ReceivedPush::path).containsExactly("/push/late");
    }

    private static QueueEvent event(UUID queueId, long sequence, Object payload) {
        return QueueEvent.newBuilder()
                .setEventId(UUID.randomUUID())
                .setQueueId(queueId)
                .setOrganizationId(UUID.randomUUID())
                .setSequence(sequence)
                .setOccurredAt(Instant.now())
                .setPayload(payload)
                .build();
    }

    private void subscribe(TestBrowser client, String token, String path, String locale) throws Exception {
        var keys = WebPushCrypto.generateVapidKeys();
        var auth = new byte[16];
        new SecureRandom().nextBytes(auth);
        var authB64 = Base64.getUrlEncoder().withoutPadding().encodeToString(auth);
        var res = client.post(
                "/api/tickets/" + token + "/push",
                Map.of(
                        "endpoint",
                        "http://127.0.0.1:" + PUSH_PORT + path,
                        "p256dh",
                        keys.publicKey(),
                        "auth",
                        authB64,
                        "locale",
                        locale));
        assertThat(res.status()).isEqualTo(204);
    }
}
