package tech.esdras.waitless.queueing.application;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import tech.esdras.waitless.queueing.domain.Ticket;
import tech.esdras.waitless.queueing.domain.TicketNumber;

public interface TicketStore {

    /** The next number of the day for a queue, from one atomic statement: no duplicates, no gaps. */
    int issueNumber(UUID queueId, LocalDate serviceDate);

    void insert(NewTicket ticket);

    int countWaiting(UUID queueId, LocalDate serviceDate);

    /** The lowest waiting number, locked; rows locked by another desk are skipped. */
    Optional<Ticket> lockNextWaiting(UUID queueId, LocalDate serviceDate);

    Optional<Ticket> lockByNumber(UUID queueId, LocalDate serviceDate, TicketNumber number);

    Optional<Ticket> lockByTokenHash(byte[] tokenHash);

    Optional<Ticket> findById(UUID id);

    void update(Ticket ticket);

    /** Removes optional customer first names from tickets closed before the retention cutoff. */
    int scrubFirstNamesClosedBefore(Instant cutoff);

    record NewTicket(
            UUID id,
            UUID organizationId,
            UUID queueId,
            LocalDate serviceDate,
            TicketNumber number,
            byte[] tokenHash,
            String firstName,
            Instant issuedAt) {}
}
