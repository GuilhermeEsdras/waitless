package tech.esdras.waitless.queueing;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
import tech.esdras.waitless.identity.CapturedMail;
import tech.esdras.waitless.realtime.QueueStreams;
import tools.jackson.databind.json.JsonMapper;

/** Desks pre-registration, recent activity feeds, average service pace, and live viewer presence. */
@IntegrationTest
class QueueManagementIT {

    @Value("${local.server.port}")
    int port;

    @Autowired
    CapturedMail mail;

    @Autowired
    JsonMapper json;

    @Autowired
    QueueStreams streams;

    @Test
    void desksCanBeConfiguredAndAppearOnSummaryAndConsole() throws Exception {
        var owner = signedIn("owner");
        var org = owner.post("/api/me/organizations", Map.of("name", "Studio Hair"))
                .body();
        var orgId = org.get("id").asString();
        var locationId = org.at("/locations/0/id").asString();
        var created = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Haircut"))
                .body();
        var code = created.get("code").asString();

        var updated =
                owner.patch("/api/me/queues/" + code, Map.of("desks", List.of(" Chair 1 ", "chair 1", "", "Chair 2")));
        assertThat(updated.status()).isEqualTo(204);

        var queues = owner.get("/api/me/organizations/" + orgId + "/queues");
        assertThat(queues.body().get(0).get("desks"))
                .extracting(n -> n.asString())
                .containsExactly("Chair 1", "Chair 2");

        var console = owner.get("/api/queues/" + code + "/console");
        assertThat(console.body().get("desks")).extracting(n -> n.asString()).containsExactly("Chair 1", "Chair 2");

        // Invalid desk length is refused.
        assertThat(owner.patch("/api/me/queues/" + code, Map.of("desks", List.of("x".repeat(21))))
                        .code())
                .isEqualTo("INVALID_INPUT");

        // Clearing desks leaves an empty list.
        assertThat(owner.patch("/api/me/queues/" + code, Map.of("desks", List.of()))
                        .status())
                .isEqualTo(204);
        assertThat(owner.get("/api/queues/" + code + "/console")
                        .body()
                        .get("desks")
                        .size())
                .isZero();
    }

    @Test
    void recentActivityShowsServedTicketsAndStrangersAreRejected() throws Exception {
        var owner = signedIn("owner");
        var org = owner.post("/api/me/organizations", Map.of("name", "Clinic Plus"))
                .body();
        var orgId = org.get("id").asString();
        var locationId = org.at("/locations/0/id").asString();
        var code = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Triage"))
                .body()
                .get("code")
                .asString();

        var anonymous = new TestBrowser(port, json);
        for (var name : List.of("Ana", "Bruno", "Carla")) {
            anonymous.post(
                    "/api/queues/" + code + "/tickets",
                    Map.of("firstName", name),
                    "Idempotency-Key",
                    UUID.randomUUID().toString());
            owner.post(
                    "/api/queues/" + code + "/call-next",
                    Map.of("desk", "Room 1"),
                    "Idempotency-Key",
                    UUID.randomUUID().toString());
            var console = owner.get("/api/queues/" + code + "/console");
            var servingNumber = console.body().at("/board/nowServing/0/number").asString();
            owner.post("/api/queues/" + code + "/tickets/" + servingNumber + "/serve", "");
        }

        var console = owner.get("/api/queues/" + code + "/console");
        assertThat(console.body().get("recent").size()).isEqualTo(3);
        assertThat(console.body().at("/recent/0/number").asString()).isEqualTo("A003");
        assertThat(console.body().at("/recent/0/desk").asString()).isEqualTo("Room 1");
        assertThat(console.body().at("/recent/0/status").asString()).isEqualTo("SERVED");
        assertThat(console.body().at("/board/averageServiceSeconds").isNull()).isFalse();

        var activity = owner.get("/api/me/organizations/" + orgId + "/activity");
        assertThat(activity.status()).isEqualTo(200);
        assertThat(activity.body().size()).isEqualTo(3);
        assertThat(activity.body().get(0).get("queueName").asString()).isEqualTo("Triage");
        assertThat(activity.body().get(0).get("firstName").asString()).isEqualTo("Carla");

        var stranger = signedIn("stranger");
        assertThat(stranger.get("/api/me/organizations/" + orgId + "/activity").code())
                .isEqualTo("ORGANIZATION_NOT_FOUND");
    }

    @Test
    void activityCanBeFilteredAndPaged() throws Exception {
        var owner = signedIn("owner");
        var org = owner.post("/api/me/organizations", Map.of("name", "Corner Bakery"))
                .body();
        var orgId = org.get("id").asString();
        var locationId = org.at("/locations/0/id").asString();
        var bread = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Bread"))
                .body()
                .get("code")
                .asString();
        var cakes = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Cakes"))
                .body()
                .get("code")
                .asString();
        closeNext(owner, bread, "Counter 1", "serve");
        closeNext(owner, bread, "Counter 1", "no-show");
        closeNext(owner, cakes, "Counter 2", "serve");

        var activity = "/api/me/organizations/" + orgId + "/activity";
        assertThat(owner.get(activity + "?queue=" + bread).body())
                .extracting(n -> n.get("queueName").asString())
                .containsExactly("Bread", "Bread");
        assertThat(owner.get(activity + "?status=NO_SHOW").body())
                .extracting(n -> n.get("number").asString())
                .containsExactly("A002");

        // The next page starts after the close time of the last row already on screen.
        var all = owner.get(activity).body();
        var next = owner.get(activity + "?before=" + all.get(0).get("closedAt").asString())
                .body();
        assertThat(next).extracting(n -> n.get("number").asString()).containsExactly("A002", "A001");

        assertThat(owner.get(activity + "?status=WAITING").code()).isEqualTo("INVALID_INPUT");
    }

    @Test
    void ownerSeesWhoIsAtEachDeskAndHowTheLastDaysWent() throws Exception {
        var owner = signedIn("owner");
        var org = owner.post("/api/me/organizations", Map.of("name", "Barber Bros"))
                .body();
        var orgId = org.get("id").asString();
        var locationId = org.at("/locations/0/id").asString();
        var code = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Haircut"))
                .body()
                .get("code")
                .asString();
        closeNext(owner, code, "Chair 1", "serve");
        closeNext(owner, code, "Chair 1", "no-show");
        take(code);
        owner.post(
                "/api/queues/" + code + "/call-next",
                Map.of("desk", "Chair 2"),
                "Idempotency-Key",
                UUID.randomUUID().toString());

        var serving =
                owner.get("/api/me/organizations/" + orgId + "/queues").body().at("/0/nowServing");
        assertThat(serving.size()).isEqualTo(1);
        assertThat(serving.at("/0/number").asString()).isEqualTo("A003");
        assertThat(serving.at("/0/desk").asString()).isEqualTo("Chair 2");

        var days = owner.get("/api/me/organizations/" + orgId + "/days?days=7").body();
        assertThat(days.size()).isEqualTo(7);
        assertThat(days.get(0).get("issued").asInt()).isZero();
        assertThat(days.get(0).get("averageWaitSeconds").isNull()).isTrue();
        var today = days.get(6);
        assertThat(today.get("issued").asInt()).isEqualTo(3);
        assertThat(today.get("served").asInt()).isEqualTo(1);
        assertThat(today.get("noShow").asInt()).isEqualTo(1);
        assertThat(today.get("averageWaitSeconds").isNull()).isFalse();

        assertThat(owner.get("/api/me/organizations/" + orgId + "/days?days=90").code())
                .isEqualTo("INVALID_INPUT");
        assertThat(signedIn("stranger")
                        .get("/api/me/organizations/" + orgId + "/days")
                        .code())
                .isEqualTo("ORGANIZATION_NOT_FOUND");
    }

    private void take(String code) throws Exception {
        new TestBrowser(port, json)
                .post(
                        "/api/queues/" + code + "/tickets",
                        Map.of(),
                        "Idempotency-Key",
                        UUID.randomUUID().toString());
    }

    private void closeNext(TestBrowser staff, String code, String desk, String action) throws Exception {
        take(code);
        var called = staff.post(
                "/api/queues/" + code + "/call-next",
                Map.of("desk", desk),
                "Idempotency-Key",
                UUID.randomUUID().toString());
        staff.post(
                "/api/queues/" + code + "/tickets/"
                        + called.body().get("number").asString() + "/" + action,
                "");
    }

    @Test
    void presenceCountsViewerStreamsOnly() {
        var queueId = UUID.randomUUID();
        var viewer1 = streams.open(queueId, "viewer");
        var viewer2 = streams.open(queueId, "viewer");
        var staff = streams.open(queueId, "staff");
        var display = streams.open(queueId, "display");

        assertThat(streams.viewersFor(queueId)).isEqualTo(2);

        viewer1.complete();
        viewer2.complete();
        staff.complete();
        display.complete();
    }

    private TestBrowser signedIn(String name) throws Exception {
        return new TestBrowser(port, json)
                .signIn(mail, name + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com");
    }
}
