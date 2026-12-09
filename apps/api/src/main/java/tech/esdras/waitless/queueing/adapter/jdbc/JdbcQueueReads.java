package tech.esdras.waitless.queueing.adapter.jdbc;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import tech.esdras.waitless.organizations.Organizations;
import tech.esdras.waitless.queueing.application.QueueReads;
import tech.esdras.waitless.queueing.application.Tokens;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.TicketStatus;

@Component
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
class JdbcQueueReads implements QueueReads {

    private final JdbcClient jdbc;
    private final Clock clock;
    private final Organizations organizations;

    JdbcQueueReads(JdbcClient jdbc, Clock clock, Organizations organizations) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.organizations = organizations;
    }

    private record QueueRow(UUID id, String code, String name, String status, long sequence, String timeZone, UUID organizationId) {}

    @Override
    public Optional<Board> board(QueueCode code) {
        return queueRow(code).map(this::board);
    }

    @Override
    public Optional<Console> console(QueueCode code) {
        return queueRow(code).map(queue -> {
            var waiting = jdbc.sql("""
                    select label, first_name, issued_at from ticket
                    where queue_id = :q and service_date = :d and status = 'WAITING' order by number
                    """)
                    .param("q", queue.id())
                    .param("d", today(queue))
                    .query((rs, i) -> new Waiting(rs.getString(1), rs.getString(2), rs.getTimestamp(3).toInstant()))
                    .list();
            return new Console(board(queue), waiting, organizations.isGuest(queue.organizationId()));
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
                .query((rs, i) -> new TicketView(
                        rs.getString("label"),
                        TicketStatus.valueOf(rs.getString("status")),
                        rs.getString("queue_id"),
                        rs.getString("public_code"),
                        rs.getString("name"),
                        QueueStatus.valueOf(rs.getString("queue_status")),
                        rs.getInt("ahead"),
                        rs.getString("desk"),
                        rs.getTimestamp("issued_at").toInstant(),
                        Optional.ofNullable(rs.getTimestamp("called_at")).map(Timestamp::toInstant).orElse(null)))
                .optional();
    }

    @Override
    public List<QueueSummary> inOrganization(UUID organizationId) {
        // Each queue's day starts at midnight in its own time zone.
        return jdbc.sql("""
                select q.public_code, q.name, q.prefix, q.status, q.location_id, q.staff_key_hash is not null as staff_link,
                       count(t.id) filter (where t.status = 'WAITING') as waiting,
                       count(t.id) filter (where t.status = 'SERVED') as served
                from queue q
                left join ticket t on t.queue_id = q.id and t.service_date = (cast(:now as timestamptz) at time zone q.time_zone)::date
                where q.organization_id = :org and q.archived_at is null
                group by q.id
                order by q.created_at, q.name
                """)
                .param("org", organizationId)
                .param("now", java.time.OffsetDateTime.now(clock))
                .query((rs, i) -> new QueueSummary(rs.getString("public_code"), rs.getString("name"), rs.getString("prefix"),
                        QueueStatus.valueOf(rs.getString("status")), rs.getString("location_id"), rs.getInt("waiting"),
                        rs.getInt("served"), rs.getBoolean("staff_link")))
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
        return new Board(queue.id().toString(), queue.code(), queue.name(), QueueStatus.valueOf(queue.status()), queue.sequence(), nowServing, waiting, served);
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
}
