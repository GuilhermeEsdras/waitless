package tech.esdras.waitless.queueing.adapter.jdbc;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.queueing.application.TicketStore;
import tech.esdras.waitless.queueing.domain.Ticket;
import tech.esdras.waitless.queueing.domain.TicketNumber;
import tech.esdras.waitless.queueing.domain.TicketStatus;

@Component
class JdbcTicketStore implements TicketStore {

    private final JdbcClient jdbc;

    JdbcTicketStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public int issueNumber(UUID queueId, LocalDate serviceDate) {
        // One atomic statement in the caller's transaction: no read-then-write, no application lock.
        return jdbc.sql("""
                insert into service_day_counter (queue_id, service_date, last_number)
                values (:queueId, :day, 1)
                on conflict (queue_id, service_date)
                do update set last_number = service_day_counter.last_number + 1
                returning last_number
                """)
                .param("queueId", queueId)
                .param("day", serviceDate)
                .query(Integer.class)
                .single();
    }

    @Override
    public void insert(NewTicket t) {
        jdbc.sql("""
                insert into ticket (id, organization_id, queue_id, service_date, number, label, token_hash, first_name, status, issued_at)
                values (:id, :org, :queueId, :day, :number, :label, :hash, :firstName, 'WAITING', :issuedAt)
                """)
                .param("id", t.id())
                .param("org", t.organizationId())
                .param("queueId", t.queueId())
                .param("day", t.serviceDate())
                .param("number", t.number().sequence())
                .param("label", t.number().label())
                .param("hash", t.tokenHash())
                .param("firstName", t.firstName())
                .param("issuedAt", Timestamp.from(t.issuedAt()))
                .update();
    }

    @Override
    public int countWaiting(UUID queueId, LocalDate serviceDate) {
        return jdbc.sql("select count(*) from ticket where queue_id = :q and service_date = :d and status = 'WAITING'")
                .param("q", queueId)
                .param("d", serviceDate)
                .query(Integer.class)
                .single();
    }

    @Override
    public Optional<Ticket> lockNextWaiting(UUID queueId, LocalDate serviceDate) {
        // SKIP LOCKED: a second desk skips the row the first one holds and takes the next one.
        return jdbc.sql("""
                select * from ticket
                where queue_id = :q and service_date = :d and status = 'WAITING'
                order by number
                limit 1
                for update skip locked
                """)
                .param("q", queueId)
                .param("d", serviceDate)
                .query(JdbcTicketStore::map)
                .optional();
    }

    @Override
    public Optional<Ticket> lockByNumber(UUID queueId, LocalDate serviceDate, TicketNumber number) {
        return jdbc.sql("select * from ticket where queue_id = :q and service_date = :d and label = :label for update")
                .param("q", queueId)
                .param("d", serviceDate)
                .param("label", number.label())
                .query(JdbcTicketStore::map)
                .optional();
    }

    @Override
    public Optional<Ticket> lockByTokenHash(byte[] tokenHash) {
        return jdbc.sql("select * from ticket where token_hash = :hash for update")
                .param("hash", tokenHash)
                .query(JdbcTicketStore::map)
                .optional();
    }

    @Override
    public Optional<Ticket> findById(UUID id) {
        return jdbc.sql("select * from ticket where id = :id")
                .param("id", id)
                .query(JdbcTicketStore::map)
                .optional();
    }

    @Override
    public void update(Ticket ticket) {
        jdbc.sql(
                        "update ticket set status = :status, desk = :desk, called_at = :calledAt, closed_at = :closedAt where id = :id")
                .param("status", ticket.status().name())
                .param("desk", ticket.desk())
                .param("calledAt", timestamp(ticket.calledAt()))
                .param("closedAt", timestamp(ticket.closedAt()))
                .param("id", ticket.id())
                .update();
    }

    @Override
    public int scrubFirstNamesClosedBefore(Instant cutoff) {
        return jdbc.sql("""
                update ticket set first_name = null
                where first_name is not null and closed_at is not null and closed_at < :cutoff
                """).param("cutoff", Timestamp.from(cutoff)).update();
    }

    private static Timestamp timestamp(Instant instant) {
        return instant == null ? null : Timestamp.from(instant);
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        var value = rs.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }

    private static Ticket map(ResultSet rs, int row) throws SQLException {
        return new Ticket(
                rs.getObject("id", UUID.class),
                rs.getObject("queue_id", UUID.class),
                TicketNumber.parse(rs.getString("label")),
                TicketStatus.valueOf(rs.getString("status")),
                rs.getString("desk"),
                instant(rs, "called_at"),
                instant(rs, "closed_at"));
    }
}
