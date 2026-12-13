package tech.esdras.waitless.queueing;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Locale;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
import tools.jackson.databind.json.JsonMapper;

/** A TV shows a short code; staff type it in the console; the TV shows that queue with no staff key. */
@IntegrationTest
class DisplayPairingIT {

    @Value("${local.server.port}")
    int port;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcClient jdbc;

    @Test
    void staffPairATvWithItsCodeAndTheTvKeepsShowingTheQueue() throws Exception {
        var staff = new TestBrowser(port, json);
        var queue = staff.post("/api/queues", Map.of("name", "Food bank"));
        var code = queue.body().get("code").asString();
        var key = queue.body().get("staffKey").asString();

        var tv = new TestBrowser(port, json);
        var pairing = tv.post("/api/displays", "{}");
        assertThat(pairing.status()).isEqualTo(201);
        var token = pairing.body().get("token").asString();
        var pairingCode = pairing.body().get("pairingCode").asString();
        assertThat(pairingCode).matches("[A-Z2-9]{6}");

        var waiting = tv.get("/api/displays/current", "X-Display-Token", token);
        assertThat(waiting.body().get("paired").asBoolean()).isFalse();
        assertThat(waiting.body().get("pairingCode").asString()).isEqualTo(pairingCode);

        // A customer, or anyone without the staff key, can't bind a TV to the queue.
        assertThat(new TestBrowser(port, json)
                        .post("/api/queues/" + code + "/displays", Map.of("pairingCode", pairingCode))
                        .code())
                .isEqualTo("STAFF_KEY_INVALID");
        assertThat(staff.post("/api/queues/" + code + "/displays", Map.of("pairingCode", "ZZZZZZ"), "X-Staff-Key", key)
                        .code())
                .isEqualTo("PAIRING_CODE_INVALID");

        // Staff type what they read on the TV, in whatever case and spacing.
        var typed = pairingCode.substring(0, 3).toLowerCase(Locale.ROOT) + " " + pairingCode.substring(3);
        var paired = staff.post("/api/queues/" + code + "/displays", Map.of("pairingCode", typed), "X-Staff-Key", key);
        assertThat(paired.status()).isEqualTo(201);
        var displayId = paired.body().get("id").asString();

        var showing = tv.get("/api/displays/current", "X-Display-Token", token);
        assertThat(showing.body().get("paired").asBoolean()).isTrue();
        assertThat(showing.body().get("queueCode").asString()).isEqualTo(code);
        assertThat(showing.body().get("pairingCode").isNull()).isTrue();

        // The code works once.
        assertThat(staff.post(
                                "/api/queues/" + code + "/displays",
                                Map.of("pairingCode", pairingCode),
                                "X-Staff-Key",
                                key)
                        .code())
                .isEqualTo("PAIRING_CODE_INVALID");

        var list = staff.get("/api/queues/" + code + "/displays", "X-Staff-Key", key);
        assertThat(list.body().findValuesAsString("id")).containsExactly(displayId);
        assertThat(list.body().get(0).get("lastSeenAt").isNull())
                .as("the TV checked in")
                .isFalse();

        // Unpairing sends the TV back to the pairing screen.
        assertThat(staff.delete("/api/queues/" + code + "/displays/" + displayId, "X-Staff-Key", key)
                        .status())
                .isEqualTo(204);
        assertThat(tv.get("/api/displays/current", "X-Display-Token", token).code())
                .isEqualTo("DISPLAY_NOT_FOUND");
    }

    @Test
    void anExpiredOrUnknownTokenIsNotFound() throws Exception {
        var tv = new TestBrowser(port, json);
        assertThat(tv.get("/api/displays/current").code()).isEqualTo("DISPLAY_NOT_FOUND");
        assertThat(tv.get("/api/displays/current", "X-Display-Token", "nope").code())
                .isEqualTo("DISPLAY_NOT_FOUND");

        var pairing = tv.post("/api/displays", "{}");
        var token = pairing.body().get("token").asString();
        jdbc.sql("update display set pairing_expires_at = now() - interval '1 minute' where pairing_code = :code")
                .param("code", pairing.body().get("pairingCode").asString())
                .update();
        assertThat(tv.get("/api/displays/current", "X-Display-Token", token).code())
                .isEqualTo("DISPLAY_NOT_FOUND");

        var staff = new TestBrowser(port, json);
        var queue = staff.post("/api/queues", Map.of("name", "Clinic"));
        assertThat(staff.post(
                                "/api/queues/" + queue.body().get("code").asString() + "/displays",
                                Map.of(
                                        "pairingCode",
                                        pairing.body().get("pairingCode").asString()),
                                "X-Staff-Key",
                                queue.body().get("staffKey").asString())
                        .code())
                .as("an expired code can't be used")
                .isEqualTo("PAIRING_CODE_INVALID");
    }

    @Test
    void aTvPairedToAnArchivedQueueGoesBackToPairing() throws Exception {
        var staff = new TestBrowser(port, json);
        var queue = staff.post("/api/queues", Map.of("name", "Truck"));
        var code = queue.body().get("code").asString();
        var tv = new TestBrowser(port, json);
        var pairing = tv.post("/api/displays", "{}");
        staff.post(
                "/api/queues/" + code + "/displays",
                Map.of("pairingCode", pairing.body().get("pairingCode").asString()),
                "X-Staff-Key",
                queue.body().get("staffKey").asString());

        jdbc.sql("update queue set archived_at = now() where public_code = :code")
                .param("code", code)
                .update();
        assertThat(tv.get(
                                "/api/displays/current",
                                "X-Display-Token",
                                pairing.body().get("token").asString())
                        .code())
                .isEqualTo("DISPLAY_NOT_FOUND");
    }
}
