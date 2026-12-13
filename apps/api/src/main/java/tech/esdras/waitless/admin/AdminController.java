package tech.esdras.waitless.admin;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.admin.AdminModels.AddOrgMemberRequest;
import tech.esdras.waitless.admin.AdminModels.AdminAccountItem;
import tech.esdras.waitless.admin.AdminModels.AdminLocationItem;
import tech.esdras.waitless.admin.AdminModels.AdminOrgDetail;
import tech.esdras.waitless.admin.AdminModels.AdminOrgItem;
import tech.esdras.waitless.admin.AdminModels.AdminOrgMemberItem;
import tech.esdras.waitless.admin.AdminModels.AdminOverview;
import tech.esdras.waitless.admin.AdminModels.AdminQueueItem;
import tech.esdras.waitless.admin.AdminModels.AuditEventView;
import tech.esdras.waitless.admin.AdminModels.CreateAdminQueueRequest;
import tech.esdras.waitless.admin.AdminModels.CreateLocationRequest;
import tech.esdras.waitless.admin.AdminModels.RenameOrgRequest;
import tech.esdras.waitless.admin.AdminModels.RevokedResponse;
import tech.esdras.waitless.admin.AdminModels.UpdateAdminQueueRequest;
import tech.esdras.waitless.admin.AdminModels.UpdateLocationRequest;
import tech.esdras.waitless.admin.AdminModels.UpdateOrgMemberRoleRequest;
import tech.esdras.waitless.audit.AuditTrail;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.identity.AccountPrincipal;
import tech.esdras.waitless.queueing.DemoControl;
import tech.esdras.waitless.queueing.DemoControl.DemoStatus;
import tech.esdras.waitless.queueing.QueueControl;
import tech.esdras.waitless.queueing.QueueControl.CreatedQueue;

/** Superadmin telemetry and governance endpoints gated strictly by configured allow-listed emails. */
@RestController
@RequestMapping("/api/admin")
class AdminController {

    private final AdminAnalyticsStore store;
    private final WaitlessProperties properties;
    private final DemoControl demoControl;
    private final QueueControl queueControl;
    private final AuditTrail audit;

    AdminController(
            AdminAnalyticsStore store,
            WaitlessProperties properties,
            DemoControl demoControl,
            QueueControl queueControl,
            AuditTrail audit) {
        this.store = store;
        this.properties = properties;
        this.demoControl = demoControl;
        this.queueControl = queueControl;
        this.audit = audit;
    }

    @GetMapping("/overview")
    AdminOverview overview(
            @RequestParam(defaultValue = "14") int days,
            @RequestParam(defaultValue = "false") boolean includeDemo,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal) {
        requireAdmin(principal);
        return store.overview(days, includeDemo, demoControl.status());
    }

    // Demo controls

    @PostMapping("/demo/pause")
    DemoStatus pauseDemo(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal, HttpServletRequest request) {
        var admin = requireAdmin(principal);
        var status = demoControl.pause();
        audit.record("DEMO_PAUSED", admin.email(), "admin", "QUEUE", status.code(), "Demo line", null, request);
        return status;
    }

    @PostMapping("/demo/resume")
    DemoStatus resumeDemo(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal, HttpServletRequest request) {
        var admin = requireAdmin(principal);
        var status = demoControl.resume();
        audit.record("DEMO_RESUMED", admin.email(), "admin", "QUEUE", status.code(), "Demo line", null, request);
        return status;
    }

    @PostMapping("/demo/reset")
    DemoStatus resetDemo(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal, HttpServletRequest request) {
        var admin = requireAdmin(principal);
        var status = demoControl.reset();
        audit.record("ADMIN_DEMO_RESET", admin.email(), "admin", "QUEUE", status.code(), "Demo line", null, request);
        return status;
    }

    // Queue governance

    @GetMapping("/queues")
    List<AdminQueueItem> queues(
            @RequestParam(defaultValue = "all") String filter,
            @RequestParam(required = false) @Nullable String q,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal) {
        requireAdmin(principal);
        return store.listQueues(filter, q);
    }

    @PostMapping("/queues/{code}/{status:open|pause|close}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void queueStatus(
            @PathVariable String code,
            @PathVariable String status,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        queueControl.changeStatus(code, status);
        audit.record(
                "ADMIN_QUEUE_STATUS",
                admin.email(),
                "admin",
                "QUEUE",
                code.toUpperCase(Locale.ROOT),
                null,
                "status=" + status,
                request);
    }

    @PostMapping("/queues/{code}/archive")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void archiveQueue(
            @PathVariable String code,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        queueControl.archive(code);
        audit.record(
                "ADMIN_QUEUE_ARCHIVED",
                admin.email(),
                "admin",
                "QUEUE",
                code.toUpperCase(Locale.ROOT),
                null,
                null,
                request);
    }

    @PatchMapping("/queues/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateQueue(
            @PathVariable String code,
            @Valid @RequestBody UpdateAdminQueueRequest body,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        queueControl.update(code, body.name(), body.desks());
        audit.record(
                "ADMIN_QUEUE_UPDATED",
                admin.email(),
                "admin",
                "QUEUE",
                code.toUpperCase(Locale.ROOT),
                body.name(),
                null,
                request);
    }

    @DeleteMapping("/queues/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteQueue(
            @PathVariable String code,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        store.deleteQueuePermanently(code);
        audit.record(
                "ADMIN_QUEUE_DELETED",
                admin.email(),
                "admin",
                "QUEUE",
                code.toUpperCase(Locale.ROOT),
                null,
                null,
                request);
    }

    // Organization governance

    @GetMapping("/organizations")
    List<AdminOrgItem> organizations(
            @RequestParam(defaultValue = "all") String filter,
            @RequestParam(required = false) @Nullable String q,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal) {
        requireAdmin(principal);
        return store.listOrganizations(filter, q);
    }

    @GetMapping("/organizations/{id}")
    AdminOrgDetail organizationDetail(
            @PathVariable UUID id, @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal) {
        requireAdmin(principal);
        return store.getOrganizationDetail(id);
    }

    @PatchMapping("/organizations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void renameOrganization(
            @PathVariable UUID id,
            @Valid @RequestBody RenameOrgRequest body,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        String name = store.renameOrganization(id, body.name());
        audit.record("ADMIN_ORG_RENAMED", admin.email(), "admin", "ORGANIZATION", id.toString(), name, null, request);
    }

    @DeleteMapping("/organizations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteOrganization(
            @PathVariable UUID id,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        String name = store.deleteOrganizationPermanently(id);
        audit.record("ADMIN_ORG_DELETED", admin.email(), "admin", "ORGANIZATION", id.toString(), name, null, request);
    }

    // Locations & queues inside any organization

    @PostMapping("/organizations/{id}/locations")
    @ResponseStatus(HttpStatus.CREATED)
    AdminLocationItem createLocation(
            @PathVariable UUID id,
            @Valid @RequestBody CreateLocationRequest body,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        var created = store.createLocation(id, body.name(), body.timeZone(), body.language());
        audit.record(
                "ADMIN_LOCATION_CREATED",
                admin.email(),
                "admin",
                "LOCATION",
                created.id(),
                created.name(),
                "org=" + id,
                request);
        return created;
    }

    @PatchMapping("/locations/{id}")
    AdminLocationItem updateLocation(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateLocationRequest body,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        var updated = store.updateLocation(id, body.name(), body.timeZone(), body.language());
        audit.record(
                "ADMIN_LOCATION_UPDATED",
                admin.email(),
                "admin",
                "LOCATION",
                id.toString(),
                updated.name(),
                null,
                request);
        return updated;
    }

    @DeleteMapping("/locations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteLocation(
            @PathVariable UUID id,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        String name = store.deleteLocation(id);
        audit.record("ADMIN_LOCATION_DELETED", admin.email(), "admin", "LOCATION", id.toString(), name, null, request);
    }

    @PostMapping("/locations/{id}/queues")
    @ResponseStatus(HttpStatus.CREATED)
    CreatedQueue createQueueAtLocation(
            @PathVariable UUID id,
            @Valid @RequestBody CreateAdminQueueRequest body,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        var created = queueControl.createAtLocation(id, body.name(), body.prefix());
        audit.record(
                "ADMIN_QUEUE_CREATED",
                admin.email(),
                "admin",
                "QUEUE",
                created.code(),
                created.name(),
                "location=" + id,
                request);
        return created;
    }

    // Team & invites inside any organization

    @PostMapping("/organizations/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    AdminOrgMemberItem addMember(
            @PathVariable UUID id,
            @Valid @RequestBody AddOrgMemberRequest body,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        var member = store.addMember(id, body.email(), body.role());
        audit.record(
                "ADMIN_MEMBER_ADDED",
                admin.email(),
                "admin",
                "ORGANIZATION",
                id.toString(),
                member.email(),
                "role=" + member.role(),
                request);
        return member;
    }

    @PatchMapping("/organizations/{id}/members/{accountId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateMemberRole(
            @PathVariable UUID id,
            @PathVariable UUID accountId,
            @Valid @RequestBody UpdateOrgMemberRoleRequest body,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        String email = store.updateMemberRole(id, accountId, body.role());
        audit.record(
                "ADMIN_MEMBER_ROLE_UPDATED",
                admin.email(),
                "admin",
                "ORGANIZATION",
                id.toString(),
                email,
                "role=" + body.role(),
                request);
    }

    @DeleteMapping("/organizations/{id}/members/{accountId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeMember(
            @PathVariable UUID id,
            @PathVariable UUID accountId,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        String email = store.removeMember(id, accountId);
        audit.record(
                "ADMIN_MEMBER_REMOVED", admin.email(), "admin", "ORGANIZATION", id.toString(), email, null, request);
    }

    @DeleteMapping("/invites/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revokeInvite(
            @PathVariable UUID id,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        String email = store.revokeInvite(id);
        audit.record("ADMIN_INVITE_REVOKED", admin.email(), "admin", "INVITE", id.toString(), email, null, request);
    }

    // Account governance

    @GetMapping("/accounts")
    List<AdminAccountItem> accounts(
            @RequestParam(required = false) @Nullable String q,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal) {
        requireAdmin(principal);
        return store.listAccounts(q);
    }

    @PostMapping("/accounts/{id}/suspend")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void suspendAccount(
            @PathVariable UUID id,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        String email = store.suspendAccount(id, admin.accountId());
        audit.record("ADMIN_ACCOUNT_SUSPENDED", admin.email(), "admin", "ACCOUNT", id.toString(), email, null, request);
    }

    @PostMapping("/accounts/{id}/unsuspend")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void unsuspendAccount(
            @PathVariable UUID id,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        String email = store.unsuspendAccount(id);
        audit.record(
                "ADMIN_ACCOUNT_UNSUSPENDED", admin.email(), "admin", "ACCOUNT", id.toString(), email, null, request);
    }

    @PostMapping("/accounts/{id}/revoke-sessions")
    RevokedResponse revokeSessions(
            @PathVariable UUID id,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal,
            HttpServletRequest request) {
        var admin = requireAdmin(principal);
        int count = store.revokeSessions(id);
        audit.record(
                "ADMIN_SESSIONS_REVOKED",
                admin.email(),
                "admin",
                "ACCOUNT",
                id.toString(),
                null,
                "revoked=" + count,
                request);
        return new RevokedResponse(count);
    }

    // Audit trail

    @GetMapping("/audit")
    List<AuditEventView> auditLog(
            @RequestParam(defaultValue = "all") String type,
            @RequestParam(defaultValue = "100") int limit,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal) {
        requireAdmin(principal);
        return store.listAudit(type, limit);
    }

    private AccountPrincipal requireAdmin(@Nullable AccountPrincipal principal) {
        if (principal == null || !properties.isAdmin(principal.email())) {
            throw new DomainException(ErrorCode.ROLE_FORBIDDEN, "Superadmin access required");
        }
        return principal;
    }
}
