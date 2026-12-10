package tech.esdras.waitless.admin;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
import tech.esdras.waitless.identity.CapturedMail;
import tools.jackson.databind.json.JsonMapper;

/** Verifies privacy-safe visit tracking and superadmin telemetry access control. */
@IntegrationTest
class AdminIT {

    @Value("${local.server.port}")
    int port;

    @Autowired
    CapturedMail mail;

    @Autowired
    JsonMapper json;

    @Test
    void visitTrackingRedactsTokensAndSuperadminSeesPlatformOverview() throws Exception {
        var visitor = new TestBrowser(port, json);

        // Anonymous visits need neither a session nor a CSRF token, and secret tokens are redacted.
        var landingVisit = visitor.post("/api/analytics/visit", Map.of("path", "/waitless", "locale", "pt-BR"));
        assertThat(landingVisit.status()).isEqualTo(204);
        var ticketVisit = visitor.post("/api/analytics/visit", Map.of("path", "/waitless/t/super-secret-token", "locale", "pt-BR"));
        assertThat(ticketVisit.status()).isEqualTo(204);
        var adminPathVisit = visitor.post("/api/analytics/visit", Map.of("path", "/waitless/admin", "locale", "en"));
        assertThat(adminPathVisit.status()).isEqualTo(204);

        // Unauthenticated overview fails with 401.
        assertThat(visitor.get("/api/admin/overview").status()).isEqualTo(401);

        // Normal user sees admin=false in session and gets 403 ROLE_FORBIDDEN on overview.
        var regularUser = new TestBrowser(port, json).signIn(mail, "regular-" + UUID.randomUUID() + "@example.com");
        var regularSession = regularUser.get("/api/auth/session");
        assertThat(regularSession.body().at("/account/admin").asBoolean()).isFalse();
        var denied = regularUser.get("/api/admin/overview");
        assertThat(denied.status()).isEqualTo(403);
        assertThat(denied.code()).isEqualTo("ROLE_FORBIDDEN");

        // Regular user creates a business, a queue, and a ticket so snapshots are non-empty.
        var createdOrg = regularUser.post("/api/me/organizations", Map.of("name", "Admin Telemetry Barbershop"));
        assertThat(createdOrg.status()).isEqualTo(201);
        var locationId = createdOrg.body().at("/locations/0/id").asString();
        var createdQueue = regularUser.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Haircut"));
        assertThat(createdQueue.status()).isEqualTo(201);
        var queueCode = createdQueue.body().get("code").asString();
        var issued = visitor.post("/api/queues/" + queueCode + "/tickets", Map.of(), "Idempotency-Key", "admin-it-" + UUID.randomUUID());
        assertThat(issued.status()).isEqualTo(201);

        // Configured superadmin sees admin=true and full telemetry.
        var superadmin = new TestBrowser(port, json).signIn(mail, "guilherme.esdras.dev@gmail.com");
        var adminSession = superadmin.get("/api/auth/session");
        assertThat(adminSession.body().at("/account/admin").asBoolean()).isTrue();

        var overview = superadmin.get("/api/admin/overview?days=14");
        assertThat(overview.status()).isEqualTo(200);
        assertThat(overview.body().get("days").asInt()).isEqualTo(14);
        assertThat(overview.body().get("daily")).hasSize(14);
        assertThat(overview.body().at("/totals/totalPageViews").asLong()).isGreaterThanOrEqualTo(2);
        assertThat(overview.body().at("/totals/uniqueVisitors").asLong()).isGreaterThanOrEqualTo(1);
        assertThat(overview.body().at("/totals/totalAccounts").asLong()).isGreaterThanOrEqualTo(2);
        assertThat(overview.body().at("/totals/realOrganizations").asLong()).isGreaterThanOrEqualTo(1);
        assertThat(overview.body().at("/totals/activeQueues").asLong()).isGreaterThanOrEqualTo(1);
        assertThat(overview.body().at("/totals/totalTickets").asLong()).isGreaterThanOrEqualTo(1);

        var pathsJson = overview.body().get("topPaths").toString();
        assertThat(pathsJson).contains("\"/t/:token\"");
        assertThat(pathsJson).doesNotContain("super-secret-token");
        assertThat(pathsJson).doesNotContain("\"/admin\"");
    }
}
