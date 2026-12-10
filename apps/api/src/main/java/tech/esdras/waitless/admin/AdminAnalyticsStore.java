package tech.esdras.waitless.admin;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.admin.AdminModels.AdminOverview;
import tech.esdras.waitless.admin.AdminModels.DailyPoint;
import tech.esdras.waitless.admin.AdminModels.OrgSnapshot;
import tech.esdras.waitless.admin.AdminModels.QueueSnapshot;
import tech.esdras.waitless.admin.AdminModels.TopPath;
import tech.esdras.waitless.admin.AdminModels.Totals;

/** Reads platform-wide analytics and stores daily hashed page views without personal identifiers. */
@Component
class AdminAnalyticsStore {

    private final JdbcClient jdbc;
    private final String pepper;

    AdminAnalyticsStore(JdbcClient jdbc, WaitlessProperties properties) {
        this.jdbc = jdbc;
        this.pepper = properties.tokenPepper();
    }

    void recordVisit(@Nullable String rawPath, @Nullable String locale, String fingerprintSource) {
        var path = PathNormalizer.normalize(rawPath);
        if (path == null) {
            return;
        }
        var today = LocalDate.now(ZoneOffset.UTC);
        var hash = sha256(pepper + "|" + today + "|" + fingerprintSource);
        var cleanLocale = normalizeLocale(locale);
        jdbc.sql("""
                insert into analytics.page_visit (visit_date, path, visitor_hash, locale)
                values (:visitDate, :path, :visitorHash, :locale)
                """)
                .param("visitDate", today)
                .param("path", path)
                .param("visitorHash", hash)
                .param("locale", cleanLocale)
                .update();
    }

    AdminOverview overview(int requestedDays) {
        int days = Math.max(7, Math.min(90, requestedDays));
        var totals = loadTotals();
        var daily = loadDaily(days);
        var topPaths = loadTopPaths(days);
        var recentOrganizations = loadRecentOrganizations();
        var recentQueues = loadRecentQueues();
        return new AdminOverview(totals, days, daily, topPaths, recentOrganizations, recentQueues);
    }

    int purgeVisitsOlderThan(int retentionDays) {
        return jdbc.sql("delete from analytics.page_visit where visit_date < current_date - :days * interval '1 day'")
                .param("days", retentionDays)
                .update();
    }

    private Totals loadTotals() {
        return jdbc.sql("""
                select
                    (select count(*) from analytics.page_visit) as total_page_views,
                    (select count(distinct visitor_hash) from analytics.page_visit) as unique_visitors,
                    (select count(*) from analytics.page_visit where visit_date >= current_date - interval '6 days') as page_views_last_7_days,
                    (select count(distinct visitor_hash) from analytics.page_visit where visit_date >= current_date - interval '6 days') as unique_visitors_last_7_days,
                    (select count(*) from core.account) as total_accounts,
                    (select count(*) from core.account where created_at >= now() - interval '7 days') as accounts_last_7_days,
                    (select count(*) from core.organization) as total_organizations,
                    (select count(*) from core.organization o
                        where exists (select 1 from core.membership m where m.organization_id = o.id)) as real_organizations,
                    (select count(*) from core.location) as total_locations,
                    (select count(*) from core.queue) as total_queues,
                    (select count(*) from core.queue where archived_at is null) as active_queues,
                    (select count(*) from core.queue where archived_at is null and status = 'OPEN') as open_queues,
                    (select count(*) from core.ticket) as total_tickets,
                    (select count(*) from core.ticket where issued_at >= date_trunc('day', now() at time zone 'UTC')) as tickets_today,
                    (select count(*) from core.ticket where status = 'SERVED') as served_tickets,
                    (select count(*) from notifications.push_subscription) as active_push_subscriptions,
                    (select count(*) from core.display where queue_id is not null) as paired_displays
                """)
                .query((rs, rowNum) -> new Totals(
                        rs.getLong("total_page_views"),
                        rs.getLong("unique_visitors"),
                        rs.getLong("page_views_last_7_days"),
                        rs.getLong("unique_visitors_last_7_days"),
                        rs.getLong("total_accounts"),
                        rs.getLong("accounts_last_7_days"),
                        rs.getLong("total_organizations"),
                        rs.getLong("real_organizations"),
                        rs.getLong("total_locations"),
                        rs.getLong("total_queues"),
                        rs.getLong("active_queues"),
                        rs.getLong("open_queues"),
                        rs.getLong("total_tickets"),
                        rs.getLong("tickets_today"),
                        rs.getLong("served_tickets"),
                        rs.getLong("active_push_subscriptions"),
                        rs.getLong("paired_displays")))
                .single();
    }

    private List<DailyPoint> loadDaily(int days) {
        return jdbc.sql("""
                with series as (
                    select generate_series(
                        (current_date - (:days - 1) * interval '1 day')::date,
                        current_date,
                        interval '1 day'
                    )::date as day
                ),
                visits as (
                    select visit_date as day, count(*) as views, count(distinct visitor_hash) as visitors
                    from analytics.page_visit
                    where visit_date >= current_date - (:days - 1) * interval '1 day'
                    group by visit_date
                ),
                accounts as (
                    select (created_at at time zone 'UTC')::date as day, count(*) as cnt
                    from core.account
                    where created_at >= date_trunc('day', now() at time zone 'UTC') - (:days - 1) * interval '1 day'
                    group by 1
                ),
                orgs as (
                    select (o.created_at at time zone 'UTC')::date as day, count(*) as cnt
                    from core.organization o
                    where exists (select 1 from core.membership m where m.organization_id = o.id)
                      and o.created_at >= date_trunc('day', now() at time zone 'UTC') - (:days - 1) * interval '1 day'
                    group by 1
                ),
                queues as (
                    select (created_at at time zone 'UTC')::date as day, count(*) as cnt
                    from core.queue
                    where created_at >= date_trunc('day', now() at time zone 'UTC') - (:days - 1) * interval '1 day'
                    group by 1
                ),
                tickets as (
                    select
                        (issued_at at time zone 'UTC')::date as day,
                        count(*) as issued,
                        count(*) filter (where status = 'SERVED') as served
                    from core.ticket
                    where issued_at >= date_trunc('day', now() at time zone 'UTC') - (:days - 1) * interval '1 day'
                    group by 1
                )
                select
                    to_char(s.day, 'YYYY-MM-DD') as date,
                    coalesce(v.views, 0) as page_views,
                    coalesce(v.visitors, 0) as unique_visitors,
                    coalesce(a.cnt, 0) as new_accounts,
                    coalesce(o.cnt, 0) as new_organizations,
                    coalesce(q.cnt, 0) as new_queues,
                    coalesce(t.issued, 0) as tickets_issued,
                    coalesce(t.served, 0) as tickets_served
                from series s
                left join visits v on v.day = s.day
                left join accounts a on a.day = s.day
                left join orgs o on o.day = s.day
                left join queues q on q.day = s.day
                left join tickets t on t.day = s.day
                order by s.day asc
                """)
                .param("days", days)
                .query((rs, rowNum) -> new DailyPoint(
                        rs.getString("date"),
                        rs.getLong("page_views"),
                        rs.getLong("unique_visitors"),
                        rs.getLong("new_accounts"),
                        rs.getLong("new_organizations"),
                        rs.getLong("new_queues"),
                        rs.getLong("tickets_issued"),
                        rs.getLong("tickets_served")))
                .list();
    }

    private List<TopPath> loadTopPaths(int days) {
        return jdbc.sql("""
                select path, count(*) as views, count(distinct visitor_hash) as unique_visitors
                from analytics.page_visit
                where visit_date >= current_date - (:days - 1) * interval '1 day'
                group by path
                order by views desc, path asc
                limit 10
                """)
                .param("days", days)
                .query((rs, rowNum) -> new TopPath(
                        rs.getString("path"),
                        rs.getLong("views"),
                        rs.getLong("unique_visitors")))
                .list();
    }

    private List<OrgSnapshot> loadRecentOrganizations() {
        return jdbc.sql("""
                select
                    o.id::text as id,
                    o.name,
                    (select count(*) from core.membership m where m.organization_id = o.id) as members,
                    (select count(*) from core.location l where l.organization_id = o.id) as locations,
                    (select count(*) from core.queue q where q.organization_id = o.id and q.archived_at is null) as queues,
                    (select count(*) from core.ticket t where t.organization_id = o.id) as tickets_total,
                    o.created_at
                from core.organization o
                where exists (select 1 from core.membership m where m.organization_id = o.id)
                order by o.created_at desc
                limit 15
                """)
                .query((rs, rowNum) -> new OrgSnapshot(
                        rs.getString("id"),
                        rs.getString("name"),
                        rs.getLong("members"),
                        rs.getLong("locations"),
                        rs.getLong("queues"),
                        rs.getLong("tickets_total"),
                        rs.getTimestamp("created_at").toInstant().toString()))
                .list();
    }

    private List<QueueSnapshot> loadRecentQueues() {
        return jdbc.sql("""
                select
                    q.public_code as code,
                    q.name,
                    o.name as organization_name,
                    q.status,
                    (select count(*) from core.ticket t where t.queue_id = q.id and t.status in ('WAITING', 'CALLED')) as waiting,
                    (select count(*) from core.ticket t where t.queue_id = q.id) as tickets_total,
                    (select count(*) from core.ticket t where t.queue_id = q.id and t.status = 'SERVED') as served_total,
                    q.created_at
                from core.queue q
                join core.organization o on o.id = q.organization_id
                where q.archived_at is null
                order by q.created_at desc
                limit 15
                """)
                .query((rs, rowNum) -> new QueueSnapshot(
                        rs.getString("code"),
                        rs.getString("name"),
                        rs.getString("organization_name"),
                        rs.getString("status"),
                        rs.getLong("waiting"),
                        rs.getLong("tickets_total"),
                        rs.getLong("served_total"),
                        rs.getTimestamp("created_at").toInstant().toString()))
                .list();
    }

    private static @Nullable String normalizeLocale(@Nullable String locale) {
        if (locale == null || locale.isBlank()) return null;
        var clean = locale.trim();
        return clean.length() > 16 ? clean.substring(0, 16) : clean;
    }

    private static byte[] sha256(String input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
