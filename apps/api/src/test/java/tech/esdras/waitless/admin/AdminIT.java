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

/** Verifies privacy-safe visit tracking, demo controls, origin audit trail, and superadmin governance. */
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
        assertThat(visitor.post("/api/analytics/visit", Map.of("path", "/waitless", "locale", "pt-BR"))
                        .status())
                .isEqualTo(204);
        assertThat(visitor.post(
                                "/api/analytics/visit",
                                Map.of("path", "/waitless/t/super-secret-token", "locale", "pt-BR"))
                        .status())
                .isEqualTo(204);
        assertThat(visitor.post("/api/analytics/visit", Map.of("path", "/waitless/admin", "locale", "en"))
                        .status())
                .isEqualTo(204);

        // Unauthenticated overview fails with 401.
        assertThat(visitor.get("/api/admin/overview").status()).isEqualTo(401);

        // Normal user sees admin=false in session and gets 403 ROLE_FORBIDDEN on overview.
        var regularEmail = "regular-" + UUID.randomUUID() + "@example.com";
        var regularUser = new TestBrowser(port, json).signIn(mail, regularEmail);
        assertThat(regularUser
                        .get("/api/auth/session")
                        .body()
                        .at("/account/admin")
                        .asBoolean())
                .isFalse();
        var denied = regularUser.get("/api/admin/overview");
        assertThat(denied.status()).isEqualTo(403);
        assertThat(denied.code()).isEqualTo("ROLE_FORBIDDEN");

        // Regular user creates a business, a queue, and a ticket.
        var createdOrg = regularUser.post("/api/me/organizations", Map.of("name", "Admin Telemetry Barbershop"));
        assertThat(createdOrg.status()).isEqualTo(201);
        var orgId = createdOrg.body().get("id").asString();
        var locationId = createdOrg.body().at("/locations/0/id").asString();
        var createdQueue = regularUser.post("/api/me/locations/" + locationId + "/queues", Map.of("name", "Haircut"));
        assertThat(createdQueue.status()).isEqualTo(201);
        var queueCode = createdQueue.body().get("code").asString();
        assertThat(visitor.post(
                                "/api/queues/" + queueCode + "/tickets",
                                Map.of(),
                                "Idempotency-Key",
                                "admin-it-" + UUID.randomUUID())
                        .status())
                .isEqualTo(201);

        // Configured superadmin signs in and sees admin=true + full telemetry.
        var superadmin = new TestBrowser(port, json).signIn(mail, "guilherme.esdras.dev@gmail.com");
        assertThat(superadmin
                        .get("/api/auth/session")
                        .body()
                        .at("/account/admin")
                        .asBoolean())
                .isTrue();

        var overview = superadmin.get("/api/admin/overview?days=14&includeDemo=false");
        assertThat(overview.status()).isEqualTo(200);
        assertThat(overview.body().get("days").asInt()).isEqualTo(14);
        assertThat(overview.body().get("includeDemo").asBoolean()).isFalse();
        assertThat(overview.body().get("daily")).hasSize(14);
        assertThat(overview.body().at("/demo/code").asString()).isEqualTo("DEMO42");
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

        // Superadmin can open another user's console directly without membership or staff key.
        assertThat(superadmin.get("/api/queues/" + queueCode + "/console").status())
                .isEqualTo(200);

        // Superadmin demo controls: reset, pause, resume.
        assertThat(superadmin
                        .post("/api/admin/demo/reset", "")
                        .body()
                        .at("/waiting")
                        .asLong())
                .isEqualTo(3);
        assertThat(superadmin
                        .post("/api/admin/demo/pause", "")
                        .body()
                        .at("/botRunning")
                        .asBoolean())
                .isFalse();
        assertThat(superadmin
                        .post("/api/admin/demo/resume", "")
                        .body()
                        .at("/botRunning")
                        .asBoolean())
                .isTrue();

        // Superadmin governance over another user's queue & organization.
        assertThat(superadmin.get("/api/admin/queues?filter=business").body().toString())
                .contains(queueCode);
        assertThat(superadmin
                        .post("/api/admin/queues/" + queueCode + "/pause", "")
                        .status())
                .isEqualTo(204);
        assertThat(superadmin
                        .patch("/api/admin/organizations/" + orgId, Map.of("name", "Renamed Barbershop"))
                        .status())
                .isEqualTo(204);
        assertThat(superadmin.get("/api/admin/organizations?filter=real").body().toString())
                .contains("Renamed Barbershop");

        // Superadmin can inspect full org detail and manage locations, queues, desks, and members.
        var orgDetail = superadmin.get("/api/admin/organizations/" + orgId);
        assertThat(orgDetail.status()).isEqualTo(200);
        assertThat(orgDetail.body().get("locations")).hasSize(1);
        assertThat(orgDetail.body().get("queues")).hasSize(1);
        assertThat(orgDetail.body().get("members")).hasSize(1);

        var createdLoc = superadmin.post(
                "/api/admin/organizations/" + orgId + "/locations",
                Map.of("name", "Downtown Branch", "timeZone", "America/Sao_Paulo", "language", "pt-BR"));
        assertThat(createdLoc.status()).isEqualTo(201);
        var branchId = createdLoc.body().get("id").asString();
        assertThat(superadmin
                        .patch("/api/admin/locations/" + branchId, Map.of("name", "Downtown Flagship"))
                        .status())
                .isEqualTo(200);

        var branchQueue = superadmin.post(
                "/api/admin/locations/" + branchId + "/queues", Map.of("name", "VIP Room", "prefix", "V"));
        assertThat(branchQueue.status()).isEqualTo(201);
        var branchQueueCode = branchQueue.body().get("code").asString();
        assertThat(superadmin
                        .patch(
                                "/api/admin/queues/" + branchQueueCode,
                                Map.of("name", "VIP Salon", "desks", java.util.List.of("Chair 1", "Chair 2")))
                        .status())
                .isEqualTo(204);

        // Cannot delete a location that still has queues; once queue is deleted, location can be deleted.
        var blockedLocDelete = superadmin.delete("/api/admin/locations/" + branchId);
        assertThat(blockedLocDelete.status()).isEqualTo(400);
        assertThat(superadmin.delete("/api/admin/queues/" + branchQueueCode).status())
                .isEqualTo(204);
        assertThat(superadmin.delete("/api/admin/locations/" + branchId).status())
                .isEqualTo(204);

        // Add superadmin account as MANAGER, promote to OWNER, then remove cleanly.
        var addedMember = superadmin.post(
                "/api/admin/organizations/" + orgId + "/members",
                Map.of("email", "guilherme.esdras.dev@gmail.com", "role", "MANAGER"));
        assertThat(addedMember.status()).isEqualTo(201);
        var adminAccountId = addedMember.body().get("accountId").asString();
        assertThat(superadmin
                        .patch(
                                "/api/admin/organizations/" + orgId + "/members/" + adminAccountId,
                                Map.of("role", "OWNER"))
                        .status())
                .isEqualTo(204);
        assertThat(superadmin
                        .delete("/api/admin/organizations/" + orgId + "/members/" + adminAccountId)
                        .status())
                .isEqualTo(204);

        // Superadmin can suspend a user (revoking their session and blocking sign-in) and unsuspend them.
        var accountsBody = superadmin.get("/api/admin/accounts").body();
        String regularId = null;
        for (var node : accountsBody) {
            if (regularEmail.equals(node.get("email").asString())) {
                regularId = node.get("id").asString();
                break;
            }
        }
        assertThat(regularId).isNotNull();
        assertThat(superadmin
                        .post("/api/admin/accounts/" + regularId + "/suspend", "")
                        .status())
                .isEqualTo(204);
        assertThat(regularUser.get("/api/auth/session").body().get("account").isNull())
                .isTrue();

        regularUser.refreshCsrf();
        regularUser.post("/api/auth/magic-link", Map.of("email", regularEmail));
        var suspendedToken = mail.to(regularEmail).getLast().token();
        var suspendedVerify = regularUser.post("/api/auth/magic-link/verify", Map.of("token", suspendedToken));
        assertThat(suspendedVerify.status()).isEqualTo(403);
        assertThat(suspendedVerify.code()).isEqualTo("ACCOUNT_SUSPENDED");

        assertThat(superadmin
                        .post("/api/admin/accounts/" + regularId + "/unsuspend", "")
                        .status())
                .isEqualTo(204);

        // Superadmin can permanently delete the queue/organization cleanly.
        assertThat(superadmin.delete("/api/admin/organizations/" + orgId).status())
                .isEqualTo(204);
        assertThat(superadmin.get("/api/admin/queues?filter=all").body().toString())
                .doesNotContain(queueCode);

        // Audit trail records creations, sign-ins, demo resets, and admin actions.
        var audit = superadmin.get("/api/admin/audit?type=all&limit=50").body().toString();
        assertThat(audit)
                .contains(
                        "ACCOUNT_SIGN_IN",
                        "ORG_CREATED",
                        "QUEUE_CREATED",
                        "ADMIN_DEMO_RESET",
                        "ADMIN_LOCATION_CREATED",
                        "ADMIN_QUEUE_CREATED",
                        "ADMIN_MEMBER_ADDED",
                        "ADMIN_ACCOUNT_SUSPENDED",
                        "ADMIN_ORG_DELETED");
    }
}
