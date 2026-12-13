package tech.esdras.waitless.organizations;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
import tech.esdras.waitless.identity.CapturedMail;
import tools.jackson.databind.json.JsonMapper;

/** Invites by email, roles, and a role check on every staff and management command. */
@IntegrationTest
class TeamIT {

    @Value("${local.server.port}")
    int port;

    @Autowired
    CapturedMail mail;

    @Autowired
    JsonMapper json;

    @Test
    void anInvitedPersonJoinsFromTheEmailLinkAndCanRunTheLineButNotTheBusiness() throws Exception {
        var owner = signedIn(unique("owner"));
        var place = setUp(owner);
        var email = unique("barber");

        var invited = owner.post(
                "/api/me/organizations/" + place.organizationId() + "/invites",
                Map.of("email", email.toUpperCase(Locale.ROOT), "role", "STAFF", "locale", "pt-BR"));
        assertThat(invited.status()).isEqualTo(201);
        assertThat(invited.body().get("email").asString()).isEqualTo(email);
        var sent = mail.to(email).getLast();
        assertThat(sent.link()).startsWith("http://localhost:3000/waitless/invite#token=");
        assertThat(sent.language()).isEqualTo("pt-BR");
        assertThat(sent.text()).contains("Barbershop").contains("equipe");

        var barber = browser();
        barber.refreshCsrf();
        var preview = barber.post("/api/invites/preview", Map.of("token", sent.token()));
        assertThat(preview.body().get("organizationName").asString()).isEqualTo("Barbershop");
        assertThat(preview.body().get("role").asString()).isEqualTo("STAFF");
        assertThat(preview.body().get("email").asString()).isEqualTo(email);

        var accepted = barber.post("/api/invites/accept", Map.of("token", sent.token()));
        assertThat(accepted.status()).isEqualTo(200);
        assertThat(accepted.body().get("organizationId").asString()).isEqualTo(place.organizationId());
        barber.refreshCsrf();
        assertThat(barber.get("/api/auth/session").body().at("/account/email").asString())
                .as("the link signed them in")
                .isEqualTo(email);

        // Staff run the line...
        assertThat(barber.get("/api/queues/" + place.code() + "/console").status())
                .isEqualTo(200);
        assertThat(barber.post("/api/queues/" + place.code() + "/pause", "").status())
                .isEqualTo(204);
        assertThat(barber.post("/api/queues/" + place.code() + "/open", "").status())
                .isEqualTo(204);
        // ...and nothing else.
        assertThat(barber.post("/api/me/locations/" + place.locationId() + "/queues", Map.of("name", "Mine"))
                        .code())
                .isEqualTo("ROLE_FORBIDDEN");
        assertThat(barber.patch("/api/me/queues/" + place.code(), Map.of("name", "Renamed"))
                        .code())
                .isEqualTo("ROLE_FORBIDDEN");
        assertThat(barber.delete("/api/me/queues/" + place.code()).code()).isEqualTo("ROLE_FORBIDDEN");
        assertThat(barber.post(
                                "/api/me/organizations/" + place.organizationId() + "/invites",
                                Map.of("email", unique("x"), "role", "STAFF"))
                        .code())
                .isEqualTo("ROLE_FORBIDDEN");
        assertThat(barber.patch("/api/me/organizations/" + place.organizationId(), Map.of("name", "Mine"))
                        .code())
                .isEqualTo("ROLE_FORBIDDEN");

        var team = barber.get("/api/me/organizations/" + place.organizationId() + "/team")
                .body();
        assertThat(team.get("members").findValuesAsString("email")).containsExactlyInAnyOrder(owner.email(), email);
        assertThat(team.get("invites").size())
                .as("pending invites are for those who manage the team")
                .isZero();

        var reused = browser();
        reused.refreshCsrf();
        assertThat(reused.post("/api/invites/accept", Map.of("token", sent.token()))
                        .code())
                .isEqualTo("INVITE_INVALID");
        assertThat(owner.post(
                                "/api/me/organizations/" + place.organizationId() + "/invites",
                                Map.of("email", email, "role", "STAFF"))
                        .code())
                .isEqualTo("ALREADY_MEMBER");
    }

    @Test
    void managersBringInStaffOnlyAndOnlyOwnersChangeRoles() throws Exception {
        var owner = signedIn(unique("owner"));
        var place = setUp(owner);
        var manager = join(owner, place, unique("manager"), "MANAGER");

        assertThat(manager.post(
                                "/api/me/organizations/" + place.organizationId() + "/invites",
                                Map.of("email", unique("s"), "role", "STAFF"))
                        .status())
                .isEqualTo(201);
        assertThat(manager.post(
                                "/api/me/organizations/" + place.organizationId() + "/invites",
                                Map.of("email", unique("m"), "role", "MANAGER"))
                        .code())
                .isEqualTo("ROLE_FORBIDDEN");
        assertThat(manager.post("/api/me/locations/" + place.locationId() + "/queues", Map.of("name", "Beard"))
                        .status())
                .as("managers run places")
                .isEqualTo(201);

        var staffEmail = unique("staff");
        var staff = join(owner, place, staffEmail, "STAFF");
        var staffId = memberId(owner, place, staffEmail);
        assertThat(manager.patch(
                                "/api/me/organizations/" + place.organizationId() + "/members/" + staffId,
                                Map.of("role", "MANAGER"))
                        .code())
                .isEqualTo("ROLE_FORBIDDEN");
        assertThat(owner.patch(
                                "/api/me/organizations/" + place.organizationId() + "/members/" + staffId,
                                Map.of("role", "MANAGER"))
                        .status())
                .isEqualTo(204);
        assertThat(staff.post("/api/me/locations/" + place.locationId() + "/queues", Map.of("name", "Promoted"))
                        .status())
                .isEqualTo(201);
    }

    @Test
    void aRemovedMemberLosesTheQueueAtOnce() throws Exception {
        var owner = signedIn(unique("owner"));
        var place = setUp(owner);
        var email = unique("volunteer");
        var volunteer = join(owner, place, email, "STAFF");
        assertThat(volunteer.get("/api/queues/" + place.code() + "/console").status())
                .isEqualTo(200);

        assertThat(owner.delete("/api/me/organizations/" + place.organizationId() + "/members/"
                                + memberId(owner, place, email))
                        .status())
                .isEqualTo(204);

        assertThat(volunteer.get("/api/queues/" + place.code() + "/console").code())
                .isEqualTo("NO_QUEUE_ACCESS");
        assertThat(volunteer
                        .get("/api/me/organizations/" + place.organizationId())
                        .code())
                .isEqualTo("ORGANIZATION_NOT_FOUND");
    }

    @Test
    void aBusinessAlwaysKeepsAnOwner() throws Exception {
        var owner = signedIn(unique("owner"));
        var place = setUp(owner);
        var ownerId = memberId(owner, place, owner.email());

        assertThat(owner.delete("/api/me/organizations/" + place.organizationId() + "/members/" + ownerId)
                        .code())
                .isEqualTo("LAST_OWNER");
        assertThat(owner.patch(
                                "/api/me/organizations/" + place.organizationId() + "/members/" + ownerId,
                                Map.of("role", "STAFF"))
                        .code())
                .isEqualTo("LAST_OWNER");

        var partner = join(owner, place, unique("partner"), "OWNER");
        assertThat(owner.delete("/api/me/organizations/" + place.organizationId() + "/members/" + ownerId)
                        .status())
                .as("with a second owner, the first may leave")
                .isEqualTo(204);
        assertThat(partner.get("/api/me/organizations/" + place.organizationId())
                        .body()
                        .get("role")
                        .asString())
                .isEqualTo("OWNER");
    }

    @Test
    void aRevokedOrReplacedInviteLinkStopsWorking() throws Exception {
        var owner = signedIn(unique("owner"));
        var place = setUp(owner);
        var email = unique("late");
        var first = owner.post(
                        "/api/me/organizations/" + place.organizationId() + "/invites",
                        Map.of("email", email, "role", "STAFF"))
                .body();
        var firstToken = mail.to(email).getLast().token();
        owner.post(
                "/api/me/organizations/" + place.organizationId() + "/invites",
                Map.of("email", email, "role", "STAFF"));
        var secondToken = mail.to(email).getLast().token();
        var stranger = browser();
        stranger.refreshCsrf();

        assertThat(stranger.post("/api/invites/preview", Map.of("token", firstToken))
                        .code())
                .as("only the newest link works")
                .isEqualTo("INVITE_INVALID");
        assertThat(owner.get("/api/me/organizations/" + place.organizationId() + "/team")
                        .body()
                        .get("invites")
                        .size())
                .isEqualTo(1);

        var pending = owner.get("/api/me/organizations/" + place.organizationId() + "/team")
                .body()
                .at("/invites/0/id")
                .asString();
        assertThat(pending).isNotEqualTo(first.get("id").asString());
        assertThat(owner.delete("/api/me/invites/" + pending).status()).isEqualTo(204);
        assertThat(stranger.post("/api/invites/accept", Map.of("token", secondToken))
                        .code())
                .isEqualTo("INVITE_INVALID");
    }

    @Test
    void acceptingAnInviteNeedsTheCsrfToken() throws Exception {
        var owner = signedIn(unique("owner"));
        var place = setUp(owner);
        var email = unique("csrf");
        owner.post(
                "/api/me/organizations/" + place.organizationId() + "/invites",
                Map.of("email", email, "role", "STAFF"));

        var refused = browser()
                .post(
                        "/api/invites/accept",
                        Map.of("token", mail.to(email).getLast().token()));

        assertThat(refused.status()).isEqualTo(403);
    }

    record Place(String organizationId, String locationId, String code) {}

    private TestBrowser join(TestBrowser owner, Place place, String email, String role) throws Exception {
        owner.post(
                "/api/me/organizations/" + place.organizationId() + "/invites", Map.of("email", email, "role", role));
        var person = browser();
        person.refreshCsrf();
        var accepted = person.post(
                "/api/invites/accept", Map.of("token", mail.to(email).getLast().token()));
        assertThat(accepted.status()).isEqualTo(200);
        person.refreshCsrf();
        return person;
    }

    private String memberId(TestBrowser owner, Place place, String email) throws Exception {
        for (var member : owner.get("/api/me/organizations/" + place.organizationId() + "/team")
                .body()
                .get("members")) {
            if (member.get("email").asString().equals(email)) {
                return member.get("accountId").asString();
            }
        }
        throw new AssertionError("No member " + email);
    }

    private Place setUp(TestBrowser owner) throws Exception {
        var organization = owner.post("/api/me/organizations", Map.of("name", "Barbershop"))
                .body();
        var locationId = organization.at("/locations/0/id").asString();
        var queue = owner.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Haircut"))
                .body();
        return new Place(
                organization.get("id").asString(), locationId, queue.get("code").asString());
    }

    private TestBrowser signedIn(String email) throws Exception {
        return browser().signIn(mail, email);
    }

    private TestBrowser browser() {
        return new TestBrowser(port, json);
    }

    private static String unique(String name) {
        return name + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }
}
