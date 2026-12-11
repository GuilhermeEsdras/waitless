package tech.esdras.waitless.queueing.adapter.jdbc;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import tech.esdras.waitless.insights.QueueInsights;
import tech.esdras.waitless.organizations.Organizations;
import tech.esdras.waitless.queueing.application.QueueReads;
import tech.esdras.waitless.queueing.application.Tokens;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.TicketStatus;
import tech.esdras.waitless.realtime.QueuePresence;

@Component
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
class JdbcQueueReads implements QueueReads {

    private static final int MIN_SAMPLES_FOR_PACE = 3;

    private final JdbcClient jdbc;
    private final Clock clock;
    private final Organizations organizations;
    private final QueuePresence presence;
    private final QueueInsights insights;

    JdbcQueueReads(JdbcClient jdbc, Clock clock, Organizations organizations, QueuePresence presence, QueueInsights insights) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.organizations = organizations;
        this.presence = presence;
        this.insights = insights;
    }

    private record QueueRow(UUID id, String code, String name, String status, long sequence, String timeZone, UUID organizationId) {}

    @Override
    public Optional<Board> board(QueueCode code) {
        return queueRow(code).map(this::board);
    }

    @Override
    public Optional<Console> console(QueueCode code) {
        return queueRow(code).map(queue -> {
            var day = today(queue);
            var waiting = jdbc.sql("""
                    select label, first_name, issued_at from ticket
                    where queue_id = :q and service_date = :d and status = 'WAITING' order by number
                    """)
                    .param("q", queue.id())
                    .param("d", day)
                    .query((rs, i) -> new Waiting(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant()))
                    .list();
            var recent = jdbc.sql("""
                    select label, first_name, status, desk, issued_at, called_at, closed_at
                    from ticket
                    where queue_id = :q and service_date = :d and status in ('SERVED', 'NO_SHOW', 'CANCELLED')
                    order by coalesce(closed_at, called_at, issued_at) desc
                    limit 20
                    """)
                    .param("q", queue.id())
                    .param("d", day)
                    .query((rs, i) -> new RecentTicket(
                            rs.getString("label"),
                            rs.getString("first_name"),
                            TicketStatus.valueOf(rs.getString("status")),
                            rs.getString("desk"),
                            rs.getTimestamp("issued_at").toInstant(),
                            instant(rs, "called_at"),
                            instant(rs, "closed_at")))
                    .list();
            var b = board(queue);
            return new Console(b, waiting, organizations.isGuest(queue.organizationId()), desksFor(queue.id()), recent, b.viewers());
        });
    }

    @Override
    public Optional<TicketView> ticket(String token) {
        return jdbc.sql("""
                select t.label, t.status, t.desk, t.issued_at, t.called_at, t.number, t.service_date,
                       q.id as queue_id, q.public_code, q.name, q.status as queue_status,
                       (select count(*) from ticket w
                         where w.queue_id = t.queue_id and w.service_date = t.service_date
                           and w.status = 'WAITING' and w.number < t.number) as ahead
                from ticket t join queue q on q.id = t.queue_id
                where t.token_hash = :hash
                """)
                .param("hash", Tokens.hash(token))
                .query((rs, i) -> {
                    var queueId = rs.getObject("queue_id", UUID.class);
                    var serviceDate = rs.getObject("service_date", LocalDate.class);
                    return new TicketView(
                            rs.getString("label"),
                            TicketStatus.valueOf(rs.getString("status")),
                            queueId.toString(),
                            rs.getString("public_code"),
                            rs.getString("name"),
                            QueueStatus.valueOf(rs.getString("queue_status")),
                            rs.getInt("ahead"),
                            rs.getString("desk"),
                            rs.getTimestamp("issued_at").toInstant(),
                            instant(rs, "called_at"),
                            insights.averageServiceSeconds(queueId)
                                    .orElseGet(() -> averageServiceSeconds(queueId, serviceDate)));
                })
                .optional();
    }

    @Override
    public List<QueueSummary> inOrganization(UUID organizationId) {
        record SummaryRow(UUID id, String code, String name, String prefix, QueueStatus status, @Nullable String locationId,
                          int waiting, int served, boolean staffLink, int paceCount, @Nullable Double paceAvg) {}

        // Each queue's day starts at midnight in its own time zone.
        var rows = jdbc.sql("""
                select q.id, q.public_code, q.name, q.prefix, q.status, q.location_id, q.staff_key_hash is not null as staff_link,
                       count(t.id) filter (where t.status = 'WAITING') as waiting,
                       count(t.id) filter (where t.status = 'SERVED') as served,
                       count(t.id) filter (where t.status = 'SERVED' and t.called_at is not null and t.closed_at is not null and t.closed_at >= t.called_at) as pace_count,
                       avg(extract(epoch from (t.closed_at - t.called_at))) filter (where t.status = 'SERVED' and t.called_at is not null and t.closed_at is not null and t.closed_at >= t.called_at) as pace_avg
                from queue q
                left join ticket t on t.queue_id = q.id and t.service_date = (cast(:now as timestamptz) at time zone q.time_zone)::date
                where q.organization_id = :org and q.archived_at is null
                group by q.id
                order by q.created_at, q.name
                """)
                .param("org", organizationId)
                .param("now", java.time.OffsetDateTime.now(clock))
                .query((rs, i) -> new SummaryRow(
                        rs.getObject("id", UUID.class),
                        rs.getString("public_code"),
                        rs.getString("name"),
                        rs.getString("prefix"),
                        QueueStatus.valueOf(rs.getString("status")),
                        rs.getString("location_id"),
                        rs.getInt("waiting"),
                        rs.getInt("served"),
                        rs.getBoolean("staff_link"),
                        rs.getInt("pace_count"),
                        rs.getObject("pace_avg") == null ? null : rs.getDouble("pace_avg")))
                .list();

        var queueIds = rows.stream().map(SummaryRow::id).toList();
        var desksByQueue = desksByQueue(queueIds);
        var viewersByQueue = presence.viewersForAll(queueIds);
        var insightsByQueue = insights.averageServiceSeconds(queueIds);

        return rows.stream()
                .map(r -> {
                    Integer pace = insightsByQueue.get(r.id());
                    if (pace == null && r.paceCount() >= MIN_SAMPLES_FOR_PACE && r.paceAvg() != null) {
                        pace = (int) Math.round(r.paceAvg());
                    }
                    return new QueueSummary(
                            r.code(),
                            r.name(),
                            r.prefix(),
                            r.status(),
                            r.locationId(),
                            r.waiting(),
                            r.served(),
                            r.staffLink(),
                            desksByQueue.getOrDefault(r.id(), List.of()),
                            viewersByQueue.getOrDefault(r.id(), 0),
                            pace);
                })
                .toList();
    }

    @Override
    public List<ActivityItem> recentInOrganization(UUID organizationId, int limit) {
        return jdbc.sql("""
                select q.public_code, q.name as queue_name, t.label, t.first_name, t.status, t.desk,
                       t.issued_at, t.called_at, t.closed_at
                from ticket t
                join queue q on q.id = t.queue_id
                where t.organization_id = :org
                  and t.closed_at is not null
                  and q.archived_at is null
                order by t.closed_at desc
                limit :limit
                """)
                .param("org", organizationId)
                .param("limit", limit)
                .query((rs, i) -> new ActivityItem(
                        rs.getString("public_code"),
                        rs.getString("queue_name"),
                        rs.getString("label"),
                        rs.getString("first_name"),
                        TicketStatus.valueOf(rs.getString("status")),
                        rs.getString("desk"),
                        rs.getTimestamp("issued_at").toInstant(),
                        instant(rs, "called_at"),
                        instant(rs, "closed_at")))
                .list();
    }

    private Board board(QueueRow queue) {
        var day = today(queue);
        var nowServing = jdbc.sql("""
                select label, desk, called_at from ticket
                where queue_id = :q and service_date = :d and status = 'CALLED'
                order by called_at desc limit 6
                """)
                .param("q", queue.id())
                .param("d", day)
                .query((rs, i) -> new Called(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant()))
                .list();
        var waiting = jdbc.sql("""
                select label from ticket where queue_id = :q and service_date = :d and status = 'WAITING' order by number
                """)
                .param("q", queue.id())
                .param("d", day)
                .query(String.class)
                .list();
        var served = jdbc.sql("select count(*) from ticket where queue_id = :q and service_date = :d and status = 'SERVED'")
                .param("q", queue.id())
                .param("d", day)
                .query(Integer.class)
                .single();
        return new Board(queue.id().toString(), queue.code(), queue.name(), QueueStatus.valueOf(queue.status()),
                queue.sequence(), nowServing, waiting, served, presence.viewersFor(queue.id()),
                insights.averageServiceSeconds(queue.id()).orElseGet(() -> averageServiceSeconds(queue.id(), day)));
    }

    private @Nullable Integer averageServiceSeconds(UUID queueId, LocalDate day) {
        return jdbc.sql("""
                select count(*) as cnt, avg(extract(epoch from (closed_at - called_at))) as avg_sec
                from ticket
                where queue_id = :q and service_date = :d and status = 'SERVED'
                  and called_at is not null and closed_at is not null and closed_at >= called_at
                """)
                .param("q", queueId)
                .param("d", day)
                .query((rs, i) -> {
                    int cnt = rs.getInt("cnt");
                    var avg = rs.getObject("avg_sec") == null ? null : rs.getDouble("avg_sec");
                    return Optional.ofNullable(cnt >= MIN_SAMPLES_FOR_PACE && avg != null ? (int) Math.round(avg) : null);
                })
                .single()
                .orElse(null);
    }

    private List<String> desksFor(UUID queueId) {
        return jdbc.sql("select name from queue_desk where queue_id = :id order by position")
                .param("id", queueId)
                .query(String.class)
                .list();
    }

    private Map<UUID, List<String>> desksByQueue(List<UUID> queueIds) {
        if (queueIds.isEmpty()) {
            return Map.of();
        }
        var result = new LinkedHashMap<UUID, List<String>>();
        jdbc.sql("select queue_id, name from queue_desk where queue_id in (:ids) order by queue_id, position")
                .param("ids", queueIds)
                .query(rs -> {
                    var qid = rs.getObject("queue_id", UUID.class);
                    result.computeIfAbsent(qid, ignored -> new ArrayList<>()).add(rs.getString("name"));
                });
        return result;
    }

    private Optional<QueueRow> queueRow(QueueCode code) {
        return jdbc.sql("""
                select id, public_code, name, status, sequence, time_zone, organization_id from queue
                where public_code = :code and archived_at is null
                """)
                .param("code", code.value())
                .query((rs, i) -> new QueueRow(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3), rs.getString(4),
                        rs.getLong(5), rs.getString(6), rs.getObject(7, UUID.class)))
                .optional();
    }

    private LocalDate today(QueueRow queue) {
        return LocalDate.now(clock.withZone(ZoneId.of(queue.timeZone())));
    }

    private static @Nullable Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp ts = rs.getTimestamp(column);
        return ts == null ? null : ts.toInstant();
    }
}
