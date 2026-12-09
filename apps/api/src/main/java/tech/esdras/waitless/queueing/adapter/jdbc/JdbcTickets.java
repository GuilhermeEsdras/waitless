package tech.esdras.waitless.queueing.adapter.jdbc;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.queueing.Tickets;
import tech.esdras.waitless.queueing.application.Tokens;
import tech.esdras.waitless.queueing.domain.TicketStatus;

@Component
class JdbcTickets implements Tickets {

    private final JdbcClient jdbc;
    private final Clock clock;

    JdbcTickets(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Override
    public Optional<ActiveTicket> findByToken(String token) {
        return jdbc.sql("""
                select q.id as queue_id, q.public_code, q.name, t.label, t.status
                from ticket t
                join queue q on q.id = t.queue_id
                where t.token_hash = :hash and q.archived_at is null
                """)
                .param("hash", Tokens.hash(token))
                .query((rs, i) -> new ActiveTicket(
                        rs.getObject("queue_id", UUID.class),
                        rs.getString("public_code"),
                        rs.getString("name"),
                        rs.getString("label"),
                        TicketStatus.valueOf(rs.getString("status")).isClosed()))
                .optional();
    }

    @Override
    public List<String> waitingNumbers(UUID queueId) {
        var zone = jdbc.sql("select time_zone from queue where id = :id and archived_at is null")
                .param("id", queueId)
                .query(String.class)
                .optional();
        if (zone.isEmpty()) {
            return List.of();
        }
        var day = LocalDate.now(clock.withZone(ZoneId.of(zone.get())));
        return jdbc.sql("""
                select label from ticket
                where queue_id = :q and service_date = :d and status = 'WAITING'
                order by number
                """)
                .param("q", queueId)
                .param("d", day)
                .query(String.class)
                .list();
    }
}
