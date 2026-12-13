package tech.esdras.waitless.organizations;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
import tech.esdras.waitless.identity.CapturedMail;
import tools.jackson.databind.json.JsonMapper;

/** An owner sets up a business, runs its queues with a session, and claims a queue made before signing in. */
@IntegrationTest
class PlacesIT {

    @Value("${local.server.port}")
    int port;

    @Autowired
    CapturedMail mail;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcClient jdbc;

    @Test
    void anOwnerSetsUpABusinessAndRunsItsQueueWithoutAStaffKey() throws Exception {
        var owner = signedIn("owner");

        var created = owner.post(
                "/api/me/organizations",
                Map.of("name", "  Zé's   Barbershop ", "timeZone", "America/Recife", "language", "pt-BR"));
        assertThat(created.status()).isEqualTo(201);
        assertThat(created.body().get("name").asString()).isEqualTo("Zé's Barbershop");
        assertThat(created.body().get("role").asString()).isEqualTo("OWNER");
        var location = created.body().at("/locations/0");
        assertThat(location.get("name").asString())
                .as("one place is named after the business")
                .isEqualTo("Zé's Barbershop");
        assertThat(location.get("timeZone").asString()).isEqualTo("America/Recife");
        var organizationId = created.body().get("id").asString();
        var locationId = location.get("id").asString();

        var haircut = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Haircut"));
        var beard = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Beard"));
        assertThat(haircut.status()).isEqualTo(201);
        assertThat(haircut.body().get("prefix").asString()).isEqualTo("A");
        assertThat(beard.body().get("prefix").asString())
                .as("each queue at a location gets its own letter")
                .isEqualTo("B");
        assertThat(haircut.body().get("staffLink").asBoolean()).isFalse();
        var code = haircut.body().get("code").asString();

        var mine = owner.get("/api/me/organizations");
        assertThat(mine.body().findValuesAsString("name")).containsExactly("Zé's Barbershop");
        var queues = owner.get("/api/me/organizations/" + organizationId + "/queues");
        assertThat(queues.body().findValuesAsString("name")).containsExactly("Haircut", "Beard");

        // The owner runs the line with their session: no staff key anywhere.
        new TestBrowser(port, json)
                .post(
                        "/api/queues/" + code + "/tickets",
                        "{}",
                        "Idempotency-Key",
                        UUID.randomUUID().toString());
        var console = owner.get("/api/queues/" + code + "/console");
        assertThat(console.status()).isEqualTo(200);
        assertThat(console.body().get("guest").asBoolean()).isFalse();
        var called = owner.post(
                "/api/queues/" + code + "/call-next",
                "{}",
                "Idempotency-Key",
                UUID.randomUUID().toString());
        assertThat(called.status()).isEqualTo(200);
        assertThat(called.body().get("number").asString()).isEqualTo("A001");

        var card = new TestBrowser(port, json).get("/api/queues/" + code + "/card");
        assertThat(card.body().get("placeName").asString()).isEqualTo("Zé's Barbershop");
        assertThat(card.body().get("language").asString()).isEqualTo("pt-BR");
    }

    @Test
    void strangersAndAnonymousCallersCannotRunAnotherBusinessQueue() throws Exception {
        var owner = signedIn("owner");
        var code = setUp(owner, "Clinic").code();
        var stranger = signedIn("stranger");
        var anonymous = new TestBrowser(port, json);

        assertThat(stranger.get("/api/queues/" + code + "/console").code()).isEqualTo("NO_QUEUE_ACCESS");
        assertThat(stranger.post("/api/queues/" + code + "/pause", "").code()).isEqualTo("NO_QUEUE_ACCESS");
        assertThat(anonymous.get("/api/queues/" + code + "/console").code()).isEqualTo("STAFF_KEY_INVALID");
        assertThat(anonymous
                        .get("/api/queues/" + code + "/console", "X-Staff-Key", "guessed")
                        .code())
                .isEqualTo("STAFF_KEY_INVALID");
        assertThat(stranger.get("/api/me/organizations/" + setUp(owner, "Other").organizationId())
                        .code())
                .as("an organization you are not in looks like it does not exist")
                .isEqualTo("ORGANIZATION_NOT_FOUND");
        assertThat(stranger.patch("/api/me/queues/" + code, Map.of("name", "Mine now"))
                        .code())
                .isEqualTo("QUEUE_NOT_FOUND");
    }

    @Test
    void aSessionCommandWithoutTheCsrfTokenIsRefused() throws Exception {
        var owner = signedIn("owner");
        var code = setUp(owner, "Food bank").code();
        owner.forgetCsrf();

        var refused = owner.post("/api/queues/" + code + "/pause", "");

        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.code()).isEqualTo("REQUEST_FORBIDDEN");
    }

    @Test
    void anOwnerClaimsAQueueMadeBeforeSigningInAndItsStaffLinkKeepsWorking() throws Exception {
        var anonymous = new TestBrowser(port, json);
        var made = anonymous
                .post("/api/queues", Map.of("name", "Food truck", "prefix", "F"))
                .body();
        var code = made.get("code").asString();
        var staffKey = made.get("staffKey").asString();
        var ticket = anonymous
                .post(
                        "/api/queues/" + code + "/tickets",
                        "{}",
                        "Idempotency-Key",
                        UUID.randomUUID().toString())
                .body();
        var guestOrganization = jdbc.sql("select organization_id from queue where public_code = :c")
                .param("c", code)
                .query(UUID.class)
                .single();

        var owner = signedIn("owner");
        var place = setUp(owner, "Tacos");
        assertThat(owner.get("/api/queues/" + code + "/console").code())
                .as("the session alone is not enough before the claim")
                .isEqualTo("NO_QUEUE_ACCESS");
        assertThat(anonymous
                        .get("/api/queues/" + code + "/console", "X-Staff-Key", staffKey)
                        .body()
                        .get("guest")
                        .asBoolean())
                .isTrue();

        var claimable = owner.post(
                "/api/me/queues/claimable",
                Map.of(
                        "queues",
                        List.of(
                                Map.of("code", code, "staffKey", staffKey),
                                Map.of("code", place.code(), "staffKey", "nope"))));
        assertThat(claimable.body().findValuesAsString("code")).containsExactly(code);

        var wrongKey = owner.post(
                "/api/me/queues/claim", Map.of("code", code, "staffKey", "nope", "locationId", place.locationId()));
        assertThat(wrongKey.code()).isEqualTo("STAFF_KEY_INVALID");

        var claimed = owner.post(
                "/api/me/queues/claim", Map.of("code", code, "staffKey", staffKey, "locationId", place.locationId()));
        assertThat(claimed.status()).isEqualTo(200);
        assertThat(claimed.body().get("prefix").asString())
                .as("tickets keep their letter")
                .isEqualTo("F");
        assertThat(claimed.body().get("staffLink").asBoolean()).isTrue();
        assertThat(owner.get("/api/me/organizations/" + place.organizationId() + "/queues")
                        .body()
                        .findValuesAsString("code"))
                .contains(code);
        assertThat(owner.get("/api/queues/" + code + "/console").status()).isEqualTo(200);
        assertThat(anonymous
                        .get("/api/queues/" + code + "/console", "X-Staff-Key", staffKey)
                        .status())
                .isEqualTo(200);
        assertThat(anonymous
                        .get("/api/tickets/" + ticket.get("token").asString())
                        .body()
                        .get("number")
                        .asString())
                .isEqualTo("F001");
        assertThat(jdbc.sql("select count(*) from organization where id = :id")
                        .param("id", guestOrganization)
                        .query(Integer.class)
                        .single())
                .as("the empty guest organization is gone")
                .isZero();

        var again = signedIn("rival");
        var rivalPlace = setUp(again, "Rival");
        assertThat(again.post(
                                "/api/me/queues/claim",
                                Map.of("code", code, "staffKey", staffKey, "locationId", rivalPlace.locationId()))
                        .code())
                .isEqualTo("QUEUE_ALREADY_CLAIMED");
    }

    @Test
    void anArchivedQueueStopsAnsweringAndLeavesTheDashboard() throws Exception {
        var owner = signedIn("owner");
        var place = setUp(owner, "Church event");

        assertThat(owner.patch("/api/me/queues/" + place.code(), Map.of("name", "Soup line"))
                        .status())
                .isEqualTo(204);
        assertThat(new TestBrowser(port, json)
                        .get("/api/queues/" + place.code() + "/board")
                        .body()
                        .get("name")
                        .asString())
                .isEqualTo("Soup line");
        assertThat(owner.delete("/api/me/queues/" + place.code()).status()).isEqualTo(204);

        assertThat(new TestBrowser(port, json)
                        .get("/api/queues/" + place.code() + "/board")
                        .code())
                .isEqualTo("QUEUE_NOT_FOUND");
        assertThat(owner.get("/api/me/organizations/" + place.organizationId() + "/queues")
                        .body()
                        .size())
                .isZero();
    }

    @Test
    void locationsCanBeAddedAndRenamedAndBadInputIsRefused() throws Exception {
        var owner = signedIn("owner");
        var place = setUp(owner, "Clinic");

        var added = owner.post(
                "/api/me/organizations/" + place.organizationId() + "/locations",
                Map.of("name", "Downtown", "timeZone", "Europe/Lisbon", "language", "en"));
        assertThat(added.status()).isEqualTo(201);
        var renamed = owner.patch("/api/me/locations/" + added.body().get("id").asString(), Map.of("name", "Old town"));
        assertThat(renamed.body().get("name").asString()).isEqualTo("Old town");
        assertThat(renamed.body().get("timeZone").asString()).isEqualTo("Europe/Lisbon");

        assertThat(owner.post("/api/me/organizations", Map.of("name", " ")).code())
                .isEqualTo("INVALID_INPUT");
        assertThat(owner.post("/api/me/organizations", Map.of("name", "X", "timeZone", "Mars/Olympus"))
                        .code())
                .isEqualTo("INVALID_INPUT");
        assertThat(owner.post("/api/me/organizations", Map.of("name", "X", "language", "fr"))
                        .code())
                .isEqualTo("INVALID_INPUT");
        assertThat(new TestBrowser(port, json).get("/api/me/organizations").code())
                .isEqualTo("NOT_SIGNED_IN");
    }

    record Place(String organizationId, String locationId, String code) {}

    private Place setUp(TestBrowser owner, String name) throws Exception {
        var organization =
                owner.post("/api/me/organizations", Map.of("name", name)).body();
        var locationId = organization.at("/locations/0/id").asString();
        var queue = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Main line"))
                .body();
        return new Place(
                organization.get("id").asString(), locationId, queue.get("code").asString());
    }

    private TestBrowser signedIn(String name) throws Exception {
        return new TestBrowser(port, json)
                .signIn(mail, name + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com");
    }
}
