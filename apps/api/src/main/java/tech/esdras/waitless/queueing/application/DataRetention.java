package tech.esdras.waitless.queueing.application;

import java.time.Clock;
import java.time.Duration;

/**
 * Privacy by design (LGPD/GDPR): deletes optional customer first names 24 hours after a ticket
 * closes, and cleans up stale idempotency keys after 7 days.
 */
public final class DataRetention {

    public static final Duration FIRST_NAME_RETENTION = Duration.ofHours(24);
    public static final Duration IDEMPOTENCY_RETENTION = Duration.ofDays(7);

    private final TicketStore tickets;
    private final IdempotencyStore idempotency;
    private final Clock clock;

    public DataRetention(TicketStore tickets, IdempotencyStore idempotency, Clock clock) {
        this.tickets = tickets;
        this.idempotency = idempotency;
        this.clock = clock;
    }

    public record Result(int namesScrubbed, int idempotencyKeysRemoved) {}

    public Result run() {
        var now = clock.instant();
        int scrubbed = tickets.scrubFirstNamesClosedBefore(now.minus(FIRST_NAME_RETENTION));
        int keysRemoved = idempotency.deleteOlderThan(now.minus(IDEMPOTENCY_RETENTION));
        return new Result(scrubbed, keysRemoved);
    }
}
