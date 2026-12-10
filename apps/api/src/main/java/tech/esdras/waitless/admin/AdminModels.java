package tech.esdras.waitless.admin;

import jakarta.validation.constraints.Size;
import java.util.List;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.queueing.DemoControl.DemoStatus;

/** DTOs exposed by the analytics and superadmin endpoints. */
public final class AdminModels {

    private AdminModels() {}

    public record VisitRequest(String path, @Nullable String locale) {}

    public record RenameOrgRequest(@Size(max = 60) String name) {}

    public record CreateLocationRequest(
            @Size(max = 60) String name,
            @Nullable String timeZone,
            @Nullable String language) {}

    public record UpdateLocationRequest(
            @Nullable @Size(max = 60) String name,
            @Nullable String timeZone,
            @Nullable String language) {}

    public record CreateAdminQueueRequest(
            @Size(max = 60) String name,
            @Nullable @Size(max = 1) String prefix) {}

    public record UpdateAdminQueueRequest(
            @Nullable @Size(max = 60) String name,
            @Nullable List<String> desks) {}

    public record AddOrgMemberRequest(String email, Role role) {}

    public record UpdateOrgMemberRoleRequest(Role role) {}

    public record RevokedResponse(int revoked) {}

    public record AdminOverview(
            Totals totals,
            int days,
            boolean includeDemo,
            DemoStatus demo,
            List<DailyPoint> daily,
            List<TopPath> topPaths,
            List<OrgSnapshot> recentOrganizations,
            List<QueueSnapshot> recentQueues) {}

    public record Totals(
            long totalPageViews,
            long uniqueVisitors,
            long pageViewsLast7Days,
            long uniqueVisitorsLast7Days,
            long totalAccounts,
            long accountsLast7Days,
            long totalOrganizations,
            long realOrganizations,
            long totalLocations,
            long totalQueues,
            long activeQueues,
            long openQueues,
            long totalTickets,
            long ticketsToday,
            long servedTickets,
            long activePushSubscriptions,
            long pairedDisplays) {}

    public record DailyPoint(
            String date,
            long pageViews,
            long uniqueVisitors,
            long newAccounts,
            long newOrganizations,
            long newQueues,
            long ticketsIssued,
            long ticketsServed) {}

    public record TopPath(String path, long views, long uniqueVisitors) {}

    public record OrgSnapshot(
            String id,
            String name,
            long members,
            long locations,
            long queues,
            long ticketsTotal,
            String createdAt) {}

    public record QueueSnapshot(
            String code,
            String name,
            String organizationName,
            String status,
            long waiting,
            long ticketsTotal,
            long servedTotal,
            String createdAt) {}

    public record AdminQueueItem(
            String code,
            String name,
            String organizationId,
            String organizationName,
            @Nullable String ownerEmail,
            boolean guest,
            boolean demo,
            String status,
            boolean archived,
            long waiting,
            long ticketsTotal,
            long servedTotal,
            String createdAt) {}

    public record AdminOrgItem(
            String id,
            String name,
            List<String> ownerEmails,
            boolean guest,
            boolean demo,
            long members,
            long locations,
            long queues,
            long activeQueues,
            long ticketsTotal,
            String createdAt) {}

    public record AdminLocationItem(
            String id,
            String name,
            String timeZone,
            String language,
            long queueCount,
            String createdAt) {}

    public record AdminOrgQueueItem(
            String code,
            String name,
            String prefix,
            @Nullable String locationId,
            @Nullable String locationName,
            String status,
            boolean archived,
            long waiting,
            long servedTotal,
            long ticketsTotal,
            List<String> desks,
            String createdAt) {}

    public record AdminOrgMemberItem(
            String accountId,
            String email,
            @Nullable String name,
            Role role,
            boolean suspended,
            String joinedAt) {}

    public record AdminOrgInviteItem(
            String id,
            String email,
            Role role,
            String createdAt,
            String expiresAt) {}

    public record AdminOrgDetail(
            String id,
            String name,
            boolean guest,
            boolean demo,
            long ticketsTotal,
            String createdAt,
            List<AdminLocationItem> locations,
            List<AdminOrgQueueItem> queues,
            List<AdminOrgMemberItem> members,
            List<AdminOrgInviteItem> pendingInvites) {}

    public record AdminAccountItem(
            String id,
            String email,
            @Nullable String name,
            boolean admin,
            boolean suspended,
            @Nullable String suspendedAt,
            long organizations,
            long activeSessions,
            String createdAt) {}

    public record AuditEventView(
            long id,
            String eventType,
            @Nullable String actorEmail,
            String source,
            @Nullable String ipMasked,
            @Nullable String userAgent,
            @Nullable String origin,
            @Nullable String targetType,
            @Nullable String targetId,
            @Nullable String targetLabel,
            @Nullable String details,
            String createdAt) {}
}
