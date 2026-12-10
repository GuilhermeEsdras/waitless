package tech.esdras.waitless.admin;

import java.util.List;
import org.jspecify.annotations.Nullable;

/** DTOs exposed by the analytics and superadmin endpoints. */
public final class AdminModels {

    private AdminModels() {}

    public record VisitRequest(String path, @Nullable String locale) {}

    public record AdminOverview(
            Totals totals,
            int days,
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
}
