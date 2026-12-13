package tech.esdras.waitless.admin;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.admin.AdminModels.AdminAccountItem;
import tech.esdras.waitless.admin.AdminModels.AdminLocationItem;
import tech.esdras.waitless.admin.AdminModels.AdminOrgDetail;
import tech.esdras.waitless.admin.AdminModels.AdminOrgInviteItem;
import tech.esdras.waitless.admin.AdminModels.AdminOrgItem;
import tech.esdras.waitless.admin.AdminModels.AdminOrgMemberItem;
import tech.esdras.waitless.admin.AdminModels.AdminOrgQueueItem;
import tech.esdras.waitless.admin.AdminModels.AdminOverview;
import tech.esdras.waitless.admin.AdminModels.AdminQueueItem;
import tech.esdras.waitless.admin.AdminModels.AuditEventView;
import tech.esdras.waitless.admin.AdminModels.DailyPoint;
import tech.esdras.waitless.admin.AdminModels.OrgSnapshot;
import tech.esdras.waitless.admin.AdminModels.QueueSnapshot;
import tech.esdras.waitless.admin.AdminModels.TopPath;
import tech.esdras.waitless.admin.AdminModels.Totals;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.queueing.DemoControl.DemoStatus;

/** Reads platform-wide analytics and executes superadmin governance actions in PostgreSQL. */
@Component
class AdminAnalyticsStore {

    private final JdbcClient jdbc;
    private final TransactionTemplate tx;
    private final WaitlessProperties properties;
    private final String pepper;
    private final String demoCode;

    AdminAnalyticsStore(JdbcClient jdbc, PlatformTransactionManager txManager, WaitlessProperties properties) {
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(txManager);
        this.properties = properties;
        this.pepper = properties.tokenPepper();
        this.demoCode = properties.demo().code();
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

    AdminOverview overview(int requestedDays, boolean includeDemo, DemoStatus demo) {
        int days = Math.max(7, Math.min(90, requestedDays));
        var totals = loadTotals(includeDemo);
        var daily = loadDaily(days, includeDemo);
        var topPaths = loadTopPaths(days);
        var recentOrganizations = loadRecentOrganizations();
        var recentQueues = loadRecentQueues(includeDemo);
        return new AdminOverview(totals, days, includeDemo, demo, daily, topPaths, recentOrganizations, recentQueues);
    }

    int purgeVisitsOlderThan(int retentionDays) {
        return jdbc.sql("delete from analytics.page_visit where visit_date < current_date - :days * interval '1 day'")
                .param("days", retentionDays)
                .update();
    }

    List<AdminQueueItem> listQueues(String filter, @Nullable String search) {
        var q = searchLike(search);
        return jdbc.sql("""
                select
                    q.public_code as code,
                    q.name,
                    o.id::text as organization_id,
                    o.name as organization_name,
                    (
                        select a.email
                        from core.membership m
                        join core.account a on a.id = m.account_id
                        where m.organization_id = o.id
                        order by case m.role when 'OWNER' then 0 when 'MANAGER' then 1 else 2 end, m.created_at asc
                        limit 1
                    ) as owner_email,
                    not exists (select 1 from core.membership m where m.organization_id = o.id) as guest,
                    (q.public_code = :demoCode) as demo,
                    q.status,
                    (q.archived_at is not null) as archived,
                    (select count(*) from core.ticket t where t.queue_id = q.id and t.status in ('WAITING', 'CALLED')) as waiting,
                    (select count(*) from core.ticket t where t.queue_id = q.id) as tickets_total,
                    (select count(*) from core.ticket t where t.queue_id = q.id and t.status = 'SERVED') as served_total,
                    q.created_at
                from core.queue q
                join core.organization o on o.id = q.organization_id
                where (
                    :filter = 'all'
                    or (:filter = 'active' and q.archived_at is null and q.public_code <> :demoCode)
                    or (:filter = 'business' and q.archived_at is null and exists (select 1 from core.membership m where m.organization_id = o.id))
                    or (:filter = 'guest' and q.archived_at is null and q.public_code <> :demoCode and not exists (select 1 from core.membership m where m.organization_id = o.id))
                    or (:filter = 'archived' and q.archived_at is not null)
                    or (:filter = 'demo' and q.public_code = :demoCode)
                )
                and (
                    :search = ''
                    or lower(q.name) like :search
                    or lower(q.public_code) like :search
                    or lower(o.name) like :search
                )
                order by (q.public_code = :demoCode) asc, q.created_at desc
                limit 100
                """)
                .param("demoCode", demoCode)
                .param("filter", filter == null ? "all" : filter)
                .param("search", q)
                .query((rs, rowNum) -> new AdminQueueItem(
                        rs.getString("code"),
                        rs.getString("name"),
                        rs.getString("organization_id"),
                        rs.getString("organization_name"),
                        rs.getString("owner_email"),
                        rs.getBoolean("guest"),
                        rs.getBoolean("demo"),
                        rs.getString("status"),
                        rs.getBoolean("archived"),
                        rs.getLong("waiting"),
                        rs.getLong("tickets_total"),
                        rs.getLong("served_total"),
                        rs.getTimestamp("created_at").toInstant().toString()))
                .list();
    }

    void deleteQueuePermanently(String rawCode) {
        String code = normalizeCode(rawCode);
        if (demoCode.equalsIgnoreCase(code)) {
            throw new DomainException(
                    ErrorCode.INVALID_INPUT, "Cannot delete the demo queue permanently; use demo reset instead");
        }
        tx.executeWithoutResult(ignored -> {
            var row = jdbc.sql("select id, organization_id from core.queue where public_code = :code")
                    .param("code", code)
                    .query((rs, rowNum) ->
                            new UUID[] {rs.getObject("id", UUID.class), rs.getObject("organization_id", UUID.class)})
                    .optional()
                    .orElseThrow(() -> new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code"));
            UUID queueId = row[0];
            UUID orgId = row[1];

            deleteQueueRows(queueId);

            long remainingQueues = jdbc.sql("select count(*) from core.queue where organization_id = :org")
                    .param("org", orgId)
                    .query(Long.class)
                    .single();
            long members = jdbc.sql("select count(*) from core.membership where organization_id = :org")
                    .param("org", orgId)
                    .query(Long.class)
                    .single();
            if (remainingQueues == 0 && members == 0) {
                jdbc.sql("delete from core.organization where id = :org")
                        .param("org", orgId)
                        .update();
            }
        });
    }

    List<AdminOrgItem> listOrganizations(String filter, @Nullable String search) {
        var q = searchLike(search);
        return jdbc.sql("""
                select
                    o.id::text as id,
                    o.name,
                    array(
                        select a.email
                        from core.membership m
                        join core.account a on a.id = m.account_id
                        where m.organization_id = o.id and m.role = 'OWNER'
                        order by a.email
                    ) as owner_emails,
                    not exists (select 1 from core.membership m where m.organization_id = o.id) as guest,
                    exists (select 1 from core.queue q where q.organization_id = o.id and q.public_code = :demoCode) as demo,
                    (select count(*) from core.membership m where m.organization_id = o.id) as members,
                    (select count(*) from core.location l where l.organization_id = o.id) as locations,
                    (select count(*) from core.queue q where q.organization_id = o.id) as queues,
                    (select count(*) from core.queue q where q.organization_id = o.id and q.archived_at is null) as active_queues,
                    (select count(*) from core.ticket t where t.organization_id = o.id) as tickets_total,
                    o.created_at
                from core.organization o
                where (
                    :filter = 'all'
                    or (:filter = 'real' and exists (select 1 from core.membership m where m.organization_id = o.id))
                    or (:filter = 'guest' and not exists (select 1 from core.membership m where m.organization_id = o.id))
                )
                and (
                    :search = ''
                    or lower(o.name) like :search
                    or exists (
                        select 1 from core.membership m
                        join core.account a on a.id = m.account_id
                        where m.organization_id = o.id and lower(a.email) like :search
                    )
                )
                order by o.created_at desc
                limit 100
                """)
                .param("demoCode", demoCode)
                .param("filter", filter == null ? "all" : filter)
                .param("search", q)
                .query((rs, rowNum) -> {
                    var arr = rs.getArray("owner_emails");
                    List<String> owners = arr == null ? List.of() : Arrays.asList((String[]) arr.getArray());
                    return new AdminOrgItem(
                            rs.getString("id"),
                            rs.getString("name"),
                            owners,
                            rs.getBoolean("guest"),
                            rs.getBoolean("demo"),
                            rs.getLong("members"),
                            rs.getLong("locations"),
                            rs.getLong("queues"),
                            rs.getLong("active_queues"),
                            rs.getLong("tickets_total"),
                            rs.getTimestamp("created_at").toInstant().toString());
                })
                .list();
    }

    String renameOrganization(UUID orgId, String rawName) {
        String name = normalizeName(rawName);
        int updated = jdbc.sql("update core.organization set name = :name where id = :id")
                .param("name", name)
                .param("id", orgId)
                .update();
        if (updated == 0) {
            throw new DomainException(ErrorCode.ORGANIZATION_NOT_FOUND, "Organization not found");
        }
        return name;
    }

    AdminOrgDetail getOrganizationDetail(UUID orgId) {
        record OrgHead(String id, String name, boolean guest, boolean demo, long ticketsTotal, String createdAt) {}
        var head = jdbc.sql("""
                select
                    o.id::text as id,
                    o.name,
                    not exists (select 1 from core.membership m where m.organization_id = o.id) as guest,
                    exists (select 1 from core.queue q where q.organization_id = o.id and q.public_code = :demoCode) as demo,
                    (select count(*) from core.ticket t where t.organization_id = o.id) as tickets_total,
                    o.created_at
                from core.organization o
                where o.id = :id
                """)
                .param("id", orgId)
                .param("demoCode", demoCode)
                .query((rs, rowNum) -> new OrgHead(
                        rs.getString("id"),
                        rs.getString("name"),
                        rs.getBoolean("guest"),
                        rs.getBoolean("demo"),
                        rs.getLong("tickets_total"),
                        rs.getTimestamp("created_at").toInstant().toString()))
                .optional()
                .orElseThrow(() -> new DomainException(ErrorCode.ORGANIZATION_NOT_FOUND, "Organization not found"));

        var locations = jdbc.sql("""
                select
                    l.id::text as id,
                    l.name,
                    l.time_zone,
                    l.language,
                    (select count(*) from core.queue q where q.location_id = l.id) as queue_count,
                    l.created_at
                from core.location l
                where l.organization_id = :org
                order by l.created_at asc
                """)
                .param("org", orgId)
                .query((rs, rowNum) -> new AdminLocationItem(
                        rs.getString("id"),
                        rs.getString("name"),
                        rs.getString("time_zone"),
                        rs.getString("language"),
                        rs.getLong("queue_count"),
                        rs.getTimestamp("created_at").toInstant().toString()))
                .list();

        var queues = jdbc.sql("""
                select
                    q.public_code as code,
                    q.name,
                    q.prefix,
                    q.location_id::text as location_id,
                    l.name as location_name,
                    q.status,
                    (q.archived_at is not null) as archived,
                    (select count(*) from core.ticket t where t.queue_id = q.id and t.status in ('WAITING', 'CALLED')) as waiting,
                    (select count(*) from core.ticket t where t.queue_id = q.id and t.status = 'SERVED') as served_total,
                    (select count(*) from core.ticket t where t.queue_id = q.id) as tickets_total,
                    array(select d.name from core.queue_desk d where d.queue_id = q.id order by d.position asc) as desks,
                    q.created_at
                from core.queue q
                left join core.location l on l.id = q.location_id
                where q.organization_id = :org
                order by (q.archived_at is not null) asc, q.created_at desc
                """)
                .param("org", orgId)
                .query((rs, rowNum) -> {
                    var desksArr = rs.getArray("desks");
                    List<String> desks = desksArr == null ? List.of() : Arrays.asList((String[]) desksArr.getArray());
                    return new AdminOrgQueueItem(
                            rs.getString("code"),
                            rs.getString("name"),
                            rs.getString("prefix").trim(),
                            rs.getString("location_id"),
                            rs.getString("location_name"),
                            rs.getString("status"),
                            rs.getBoolean("archived"),
                            rs.getLong("waiting"),
                            rs.getLong("served_total"),
                            rs.getLong("tickets_total"),
                            desks,
                            rs.getTimestamp("created_at").toInstant().toString());
                })
                .list();

        var members = jdbc.sql("""
                select
                    a.id::text as account_id,
                    a.email,
                    a.name,
                    m.role,
                    (a.suspended_at is not null) as suspended,
                    m.created_at
                from core.membership m
                join core.account a on a.id = m.account_id
                where m.organization_id = :org
                order by case m.role when 'OWNER' then 0 when 'MANAGER' then 1 else 2 end, m.created_at asc
                """)
                .param("org", orgId)
                .query((rs, rowNum) -> new AdminOrgMemberItem(
                        rs.getString("account_id"),
                        rs.getString("email"),
                        rs.getString("name"),
                        Role.valueOf(rs.getString("role")),
                        rs.getBoolean("suspended"),
                        rs.getTimestamp("created_at").toInstant().toString()))
                .list();

        var pendingInvites = jdbc.sql("""
                select id::text as id, email, role, created_at, expires_at
                from core.invite
                where organization_id = :org
                  and accepted_at is null
                  and revoked_at is null
                  and expires_at > now()
                order by created_at desc
                """)
                .param("org", orgId)
                .query((rs, rowNum) -> new AdminOrgInviteItem(
                        rs.getString("id"),
                        rs.getString("email"),
                        Role.valueOf(rs.getString("role")),
                        rs.getTimestamp("created_at").toInstant().toString(),
                        rs.getTimestamp("expires_at").toInstant().toString()))
                .list();

        return new AdminOrgDetail(
                head.id(),
                head.name(),
                head.guest(),
                head.demo(),
                head.ticketsTotal(),
                head.createdAt(),
                locations,
                queues,
                members,
                pendingInvites);
    }

    AdminLocationItem createLocation(
            UUID orgId, String rawName, @Nullable String rawTimeZone, @Nullable String rawLanguage) {
        String name = normalizeName(rawName);
        String timeZone = normalizeTimeZone(rawTimeZone);
        String language = normalizeLanguage(rawLanguage);
        boolean orgExists = jdbc.sql("select count(*) from core.organization where id = :id")
                        .param("id", orgId)
                        .query(Long.class)
                        .single()
                > 0;
        if (!orgExists) {
            throw new DomainException(ErrorCode.ORGANIZATION_NOT_FOUND, "Organization not found");
        }
        UUID id = UUID.randomUUID();
        var createdAt = jdbc.sql("""
                insert into core.location (id, organization_id, name, time_zone, language)
                values (:id, :org, :name, :zone, :lang)
                returning created_at
                """)
                .param("id", id)
                .param("org", orgId)
                .param("name", name)
                .param("zone", timeZone)
                .param("lang", language)
                .query((rs, rowNum) -> rs.getTimestamp("created_at").toInstant().toString())
                .single();
        return new AdminLocationItem(id.toString(), name, timeZone, language, 0L, createdAt);
    }

    AdminLocationItem updateLocation(
            UUID locationId, @Nullable String rawName, @Nullable String rawTimeZone, @Nullable String rawLanguage) {
        record CurrentLocation(String name, String timeZone, String language, long queueCount, String createdAt) {}
        var current = jdbc.sql("""
                select
                    l.name,
                    l.time_zone,
                    l.language,
                    (select count(*) from core.queue q where q.location_id = l.id) as queue_count,
                    l.created_at
                from core.location l
                where l.id = :id
                """)
                .param("id", locationId)
                .query((rs, rowNum) -> new CurrentLocation(
                        rs.getString("name"),
                        rs.getString("time_zone"),
                        rs.getString("language"),
                        rs.getLong("queue_count"),
                        rs.getTimestamp("created_at").toInstant().toString()))
                .optional()
                .orElseThrow(() -> new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found"));

        String name = rawName == null ? current.name() : normalizeName(rawName);
        String timeZone = rawTimeZone == null ? current.timeZone() : normalizeTimeZone(rawTimeZone);
        String language = rawLanguage == null ? current.language() : normalizeLanguage(rawLanguage);

        jdbc.sql("update core.location set name = :name, time_zone = :zone, language = :lang where id = :id")
                .param("name", name)
                .param("zone", timeZone)
                .param("lang", language)
                .param("id", locationId)
                .update();
        return new AdminLocationItem(
                locationId.toString(), name, timeZone, language, current.queueCount(), current.createdAt());
    }

    String deleteLocation(UUID locationId) {
        return tx.execute(status -> {
            String name = jdbc.sql("select name from core.location where id = :id")
                    .param("id", locationId)
                    .query(String.class)
                    .optional()
                    .orElseThrow(() -> new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found"));
            long queueCount = jdbc.sql("select count(*) from core.queue where location_id = :id")
                    .param("id", locationId)
                    .query(Long.class)
                    .single();
            if (queueCount > 0) {
                throw new DomainException(
                        ErrorCode.INVALID_INPUT, "Delete all queues in this location before removing it");
            }
            jdbc.sql("delete from core.location where id = :id")
                    .param("id", locationId)
                    .update();
            return name;
        });
    }

    AdminOrgMemberItem addMember(UUID orgId, String rawEmail, @Nullable Role role) {
        if (role == null) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Role is required");
        }
        if (rawEmail == null || rawEmail.isBlank()) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Email is required");
        }
        String email = rawEmail.strip().toLowerCase(Locale.ROOT);
        boolean orgExists = jdbc.sql("select count(*) from core.organization where id = :id")
                        .param("id", orgId)
                        .query(Long.class)
                        .single()
                > 0;
        if (!orgExists) {
            throw new DomainException(ErrorCode.ORGANIZATION_NOT_FOUND, "Organization not found");
        }
        record AccountRow(UUID id, String email, @Nullable String name, boolean suspended) {}
        var account = jdbc.sql(
                        "select id, email, name, (suspended_at is not null) as suspended from core.account where email = :email")
                .param("email", email)
                .query((rs, rowNum) -> new AccountRow(
                        rs.getObject("id", UUID.class),
                        rs.getString("email"),
                        rs.getString("name"),
                        rs.getBoolean("suspended")))
                .optional()
                .orElseThrow(() -> new DomainException(ErrorCode.MEMBER_NOT_FOUND, "Account not found"));

        boolean alreadyMember =
                jdbc.sql("select count(*) from core.membership where organization_id = :org and account_id = :acc")
                                .param("org", orgId)
                                .param("acc", account.id())
                                .query(Long.class)
                                .single()
                        > 0;
        if (alreadyMember) {
            throw new DomainException(ErrorCode.ALREADY_MEMBER, "This account is already a member");
        }

        var joinedAt = jdbc.sql("""
                insert into core.membership (organization_id, account_id, role)
                values (:org, :acc, :role)
                returning created_at
                """)
                .param("org", orgId)
                .param("acc", account.id())
                .param("role", role.name())
                .query((rs, rowNum) -> rs.getTimestamp("created_at").toInstant().toString())
                .single();
        return new AdminOrgMemberItem(
                account.id().toString(), account.email(), account.name(), role, account.suspended(), joinedAt);
    }

    String updateMemberRole(UUID orgId, UUID accountId, @Nullable Role role) {
        if (role == null) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Role is required");
        }
        return tx.execute(status -> {
            var current = findMember(orgId, accountId);
            if (current.role() == Role.OWNER && role != Role.OWNER) {
                requireNotLastOwner(orgId);
            }
            jdbc.sql("update core.membership set role = :role where organization_id = :org and account_id = :acc")
                    .param("role", role.name())
                    .param("org", orgId)
                    .param("acc", accountId)
                    .update();
            return current.email();
        });
    }

    String removeMember(UUID orgId, UUID accountId) {
        return tx.execute(status -> {
            var current = findMember(orgId, accountId);
            if (current.role() == Role.OWNER) {
                requireNotLastOwner(orgId);
            }
            jdbc.sql("delete from core.membership where organization_id = :org and account_id = :acc")
                    .param("org", orgId)
                    .param("acc", accountId)
                    .update();
            return current.email();
        });
    }

    private record MemberRow(Role role, String email) {}

    private MemberRow findMember(UUID orgId, UUID accountId) {
        return jdbc.sql("""
                select m.role, a.email
                from core.membership m
                join core.account a on a.id = m.account_id
                where m.organization_id = :org and m.account_id = :acc
                """)
                .param("org", orgId)
                .param("acc", accountId)
                .query((rs, rowNum) -> new MemberRow(Role.valueOf(rs.getString("role")), rs.getString("email")))
                .optional()
                .orElseThrow(() -> new DomainException(ErrorCode.MEMBER_NOT_FOUND, "Member not found"));
    }

    private void requireNotLastOwner(UUID orgId) {
        long ownerCount = jdbc.sql(
                        "select count(*) from core.membership where organization_id = :org and role = 'OWNER'")
                .param("org", orgId)
                .query(Long.class)
                .single();
        if (ownerCount <= 1) {
            throw new DomainException(ErrorCode.LAST_OWNER, "The business must keep at least one owner");
        }
    }

    String revokeInvite(UUID inviteId) {
        return jdbc.sql("""
                update core.invite
                set revoked_at = now()
                where id = :id and accepted_at is null and revoked_at is null
                returning email
                """)
                .param("id", inviteId)
                .query(String.class)
                .optional()
                .orElseThrow(() -> new DomainException(ErrorCode.INVITE_INVALID, "Invite not found or already closed"));
    }

    String deleteOrganizationPermanently(UUID orgId) {
        return tx.execute(status -> {
            String orgName = jdbc.sql("select name from core.organization where id = :id")
                    .param("id", orgId)
                    .query(String.class)
                    .optional()
                    .orElseThrow(() -> new DomainException(ErrorCode.ORGANIZATION_NOT_FOUND, "Organization not found"));

            boolean ownsDemo = jdbc.sql("""
                    select count(*) from core.queue
                    where organization_id = :org and public_code = :demoCode
                    """)
                            .param("org", orgId)
                            .param("demoCode", demoCode)
                            .query(Long.class)
                            .single()
                    > 0;
            if (ownsDemo) {
                throw new DomainException(ErrorCode.INVALID_INPUT, "Cannot delete the demo organization");
            }

            List<UUID> queueIds = jdbc.sql("select id from core.queue where organization_id = :org")
                    .param("org", orgId)
                    .query(UUID.class)
                    .list();
            for (UUID qid : queueIds) {
                deleteQueueRows(qid);
            }
            jdbc.sql("delete from core.invite where organization_id = :org")
                    .param("org", orgId)
                    .update();
            jdbc.sql("delete from core.location where organization_id = :org")
                    .param("org", orgId)
                    .update();
            jdbc.sql("delete from core.membership where organization_id = :org")
                    .param("org", orgId)
                    .update();
            jdbc.sql("delete from core.organization where id = :org")
                    .param("org", orgId)
                    .update();
            return orgName;
        });
    }

    List<AdminAccountItem> listAccounts(@Nullable String search) {
        var q = searchLike(search);
        return jdbc.sql("""
                select
                    a.id::text as id,
                    a.email,
                    a.name,
                    a.suspended_at,
                    (select count(*) from core.membership m where m.account_id = a.id) as organizations,
                    (select count(*) from core.spring_session s
                        where s.principal_name = a.id::text
                          and s.expiry_time > (extract(epoch from now()) * 1000)::bigint) as active_sessions,
                    a.created_at
                from core.account a
                where (:search = '' or lower(a.email) like :search or lower(coalesce(a.name, '')) like :search)
                order by a.created_at desc
                limit 100
                """)
                .param("search", q)
                .query((rs, rowNum) -> {
                    String email = rs.getString("email");
                    var suspendedAt = rs.getTimestamp("suspended_at");
                    return new AdminAccountItem(
                            rs.getString("id"),
                            email,
                            rs.getString("name"),
                            properties.isAdmin(email),
                            suspendedAt != null,
                            suspendedAt == null ? null : suspendedAt.toInstant().toString(),
                            rs.getLong("organizations"),
                            rs.getLong("active_sessions"),
                            rs.getTimestamp("created_at").toInstant().toString());
                })
                .list();
    }

    String suspendAccount(UUID accountId, UUID actingAdminId) {
        if (accountId.equals(actingAdminId)) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "You cannot suspend your own superadmin account");
        }
        return tx.execute(status -> {
            String email = jdbc.sql("""
                    update core.account
                    set suspended_at = coalesce(suspended_at, now())
                    where id = :id
                    returning email
                    """)
                    .param("id", accountId)
                    .query(String.class)
                    .optional()
                    .orElseThrow(() -> new DomainException(ErrorCode.MEMBER_NOT_FOUND, "Account not found"));
            jdbc.sql("delete from core.spring_session where principal_name = :principal")
                    .param("principal", accountId.toString())
                    .update();
            return email;
        });
    }

    String unsuspendAccount(UUID accountId) {
        return jdbc.sql("""
                update core.account
                set suspended_at = null
                where id = :id
                returning email
                """)
                .param("id", accountId)
                .query(String.class)
                .optional()
                .orElseThrow(() -> new DomainException(ErrorCode.MEMBER_NOT_FOUND, "Account not found"));
    }

    int revokeSessions(UUID accountId) {
        boolean exists = jdbc.sql("select count(*) from core.account where id = :id")
                        .param("id", accountId)
                        .query(Long.class)
                        .single()
                > 0;
        if (!exists) {
            throw new DomainException(ErrorCode.MEMBER_NOT_FOUND, "Account not found");
        }
        return jdbc.sql("delete from core.spring_session where principal_name = :principal")
                .param("principal", accountId.toString())
                .update();
    }

    List<AuditEventView> listAudit(@Nullable String typeFilter, int requestedLimit) {
        int limit = Math.max(10, Math.min(200, requestedLimit));
        String filter = typeFilter == null ? "all" : typeFilter.trim().toLowerCase(Locale.ROOT);
        return jdbc.sql("""
                select id, event_type, actor_email, source, ip_masked, user_agent, origin,
                       target_type, target_id, target_label, details, created_at
                from analytics.audit_log
                where (
                    :filter = 'all'
                    or (:filter = 'queues' and event_type like 'QUEUE_%')
                    or (:filter = 'orgs' and event_type like 'ORG_%')
                    or (:filter = 'auth' and event_type like 'ACCOUNT_%')
                    or (:filter = 'admin' and (event_type like 'ADMIN_%' or event_type like 'DEMO_%'))
                )
                order by created_at desc, id desc
                limit :limit
                """)
                .param("filter", filter)
                .param("limit", limit)
                .query((rs, rowNum) -> new AuditEventView(
                        rs.getLong("id"),
                        rs.getString("event_type"),
                        rs.getString("actor_email"),
                        rs.getString("source"),
                        rs.getString("ip_masked"),
                        rs.getString("user_agent"),
                        rs.getString("origin"),
                        rs.getString("target_type"),
                        rs.getString("target_id"),
                        rs.getString("target_label"),
                        rs.getString("details"),
                        rs.getTimestamp("created_at").toInstant().toString()))
                .list();
    }

    private void deleteQueueRows(UUID queueId) {
        jdbc.sql("delete from notifications.push_subscription where queue_id = :id")
                .param("id", queueId)
                .update();
        jdbc.sql("delete from notifications.queue_cursor where queue_id = :id")
                .param("id", queueId)
                .update();
        jdbc.sql("delete from core.queue_desk where queue_id = :id")
                .param("id", queueId)
                .update();
        jdbc.sql("delete from core.display where queue_id = :id")
                .param("id", queueId)
                .update();
        jdbc.sql("delete from core.ticket where queue_id = :id")
                .param("id", queueId)
                .update();
        jdbc.sql("delete from core.service_day_counter where queue_id = :id")
                .param("id", queueId)
                .update();
        jdbc.sql("delete from core.idempotency_key where scope like :scope")
                .param("scope", "%:" + queueId)
                .update();
        jdbc.sql("delete from core.queue where id = :id").param("id", queueId).update();
    }

    private Totals loadTotals(boolean includeDemo) {
        return jdbc.sql("""
                select
                    (select count(*) from analytics.page_visit) as total_page_views,
                    (select count(distinct visitor_hash) from analytics.page_visit) as unique_visitors,
                    (select count(*) from analytics.page_visit where visit_date >= current_date - interval '6 days') as page_views_last_7_days,
                    (select count(distinct visitor_hash) from analytics.page_visit where visit_date >= current_date - interval '6 days') as unique_visitors_last_7_days,
                    (select count(*) from core.account) as total_accounts,
                    (select count(*) from core.account where created_at >= now() - interval '7 days') as accounts_last_7_days,
                    (select count(*) from core.organization o
                        where (:includeDemo or not exists (select 1 from core.queue q where q.organization_id = o.id and q.public_code = :demoCode))) as total_organizations,
                    (select count(*) from core.organization o
                        where exists (select 1 from core.membership m where m.organization_id = o.id)) as real_organizations,
                    (select count(*) from core.location) as total_locations,
                    (select count(*) from core.queue q where (:includeDemo or q.public_code <> :demoCode)) as total_queues,
                    (select count(*) from core.queue q where q.archived_at is null and (:includeDemo or q.public_code <> :demoCode)) as active_queues,
                    (select count(*) from core.queue q where q.archived_at is null and q.status = 'OPEN' and (:includeDemo or q.public_code <> :demoCode)) as open_queues,
                    (select count(*) from core.ticket t
                        join core.queue q on q.id = t.queue_id
                        where (:includeDemo or q.public_code <> :demoCode)) as total_tickets,
                    (select count(*) from core.ticket t
                        join core.queue q on q.id = t.queue_id
                        where t.issued_at >= date_trunc('day', now() at time zone 'UTC')
                          and (:includeDemo or q.public_code <> :demoCode)) as tickets_today,
                    (select count(*) from core.ticket t
                        join core.queue q on q.id = t.queue_id
                        where t.status = 'SERVED'
                          and (:includeDemo or q.public_code <> :demoCode)) as served_tickets,
                    (select count(*) from notifications.push_subscription) as active_push_subscriptions,
                    (select count(*) from core.display where queue_id is not null) as paired_displays
                """)
                .param("includeDemo", includeDemo)
                .param("demoCode", demoCode)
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

    private List<DailyPoint> loadDaily(int days, boolean includeDemo) {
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
                    select (q.created_at at time zone 'UTC')::date as day, count(*) as cnt
                    from core.queue q
                    where (:includeDemo or q.public_code <> :demoCode)
                      and q.created_at >= date_trunc('day', now() at time zone 'UTC') - (:days - 1) * interval '1 day'
                    group by 1
                ),
                tickets as (
                    select
                        (t.issued_at at time zone 'UTC')::date as day,
                        count(*) as issued,
                        count(*) filter (where t.status = 'SERVED') as served
                    from core.ticket t
                    join core.queue q on q.id = t.queue_id
                    where (:includeDemo or q.public_code <> :demoCode)
                      and t.issued_at >= date_trunc('day', now() at time zone 'UTC') - (:days - 1) * interval '1 day'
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
                .param("includeDemo", includeDemo)
                .param("demoCode", demoCode)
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
                .query((rs, rowNum) ->
                        new TopPath(rs.getString("path"), rs.getLong("views"), rs.getLong("unique_visitors")))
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

    private List<QueueSnapshot> loadRecentQueues(boolean includeDemo) {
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
                  and (:includeDemo or q.public_code <> :demoCode)
                order by q.created_at desc
                limit 15
                """)
                .param("includeDemo", includeDemo)
                .param("demoCode", demoCode)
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

    private static final Set<String> SUPPORTED_LANGUAGES = Set.of("en", "pt-BR");

    private static String normalizeName(String raw) {
        var name = raw == null ? "" : raw.strip().replaceAll("\\s+", " ");
        if (name.isEmpty() || name.length() > 60) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Names must have 1 to 60 characters");
        }
        return name;
    }

    private static String normalizeTimeZone(@Nullable String raw) {
        if (raw == null || raw.isBlank()) {
            return "America/Sao_Paulo";
        }
        try {
            return ZoneId.of(raw.strip()).getId();
        } catch (DateTimeException e) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Unknown time zone " + raw);
        }
    }

    private static String normalizeLanguage(@Nullable String raw) {
        if (raw == null || raw.isBlank()) {
            return "en";
        }
        return SUPPORTED_LANGUAGES.stream()
                .filter(tag -> tag.equalsIgnoreCase(raw.strip()))
                .findFirst()
                .orElseThrow(() ->
                        new DomainException(ErrorCode.INVALID_INPUT, "Language must be one of " + SUPPORTED_LANGUAGES));
    }

    private static String normalizeCode(String code) {
        if (code == null || code.isBlank()) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Queue code is required");
        }
        return code.trim().toUpperCase(Locale.ROOT);
    }

    private static String searchLike(@Nullable String search) {
        if (search == null || search.isBlank()) return "";
        return "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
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
