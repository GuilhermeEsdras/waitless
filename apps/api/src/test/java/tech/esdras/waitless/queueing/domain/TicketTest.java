package tech.esdras.waitless.queueing.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

class TicketTest {

    private static final Instant NOW = Instant.parse("2026-12-06T12:00:00Z");

    private static Ticket waiting() {
        return new Ticket(
                UUID.randomUUID(), UUID.randomUUID(), new TicketNumber('A', 7), TicketStatus.WAITING, null, null, null);
    }

    @Test
    void walksTheHappyPath() {
        var ticket = waiting();
        assertThat(ticket.call("Desk 2", NOW)).isEqualTo(QueueChange.Kind.TICKET_CALLED);
        assertThat(ticket.recall(NOW.plusSeconds(30))).isEqualTo(QueueChange.Kind.TICKET_RECALLED);
        assertThat(ticket.serve(NOW.plusSeconds(60))).isEqualTo(QueueChange.Kind.TICKET_SERVED);
        assertThat(ticket.status()).isEqualTo(TicketStatus.SERVED);
        assertThat(ticket.desk()).isEqualTo("Desk 2");
        assertThat(ticket.closedAt()).isEqualTo(NOW.plusSeconds(60));
    }

    @Test
    void aWaitingTicketCannotBeServedOrRecalled() {
        assertThatThrownBy(() -> waiting().serve(NOW))
                .isInstanceOf(DomainException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.ILLEGAL_TRANSITION);
        assertThatThrownBy(() -> waiting().recall(NOW)).isInstanceOf(DomainException.class);
    }

    @Test
    void aClosedTicketStaysClosed() {
        var ticket = waiting();
        ticket.cancel(NOW);
        assertThatThrownBy(() -> ticket.call(null, NOW)).isInstanceOf(DomainException.class);
        assertThat(ticket.status().isClosed()).isTrue();
    }

    @Test
    void aCalledTicketCannotLeaveTheLine() {
        var ticket = waiting();
        ticket.call(null, NOW);
        assertThatThrownBy(() -> ticket.cancel(NOW)).isInstanceOf(DomainException.class);
        assertThat(ticket.markNoShow(NOW)).isEqualTo(QueueChange.Kind.TICKET_NO_SHOW);
    }
}
