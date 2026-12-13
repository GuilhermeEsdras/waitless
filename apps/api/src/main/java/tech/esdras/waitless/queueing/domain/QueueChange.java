package tech.esdras.waitless.queueing.domain;

import java.time.Instant;
import java.util.UUID;

/**
 * Something that happened to a queue, numbered by the queue's {@code sequence}. Published inside the
 * same transaction as the change and relayed to Kafka after commit.
 */
public record QueueChange(
        UUID eventId,
        UUID queueId,
        UUID organizationId,
        long sequence,
        Instant occurredAt,
        Kind kind,
        String number,
        String desk) {

    public enum Kind {
        QUEUE_OPENED,
        QUEUE_PAUSED,
        QUEUE_CLOSED,
        TICKET_ISSUED,
        TICKET_CALLED,
        TICKET_RECALLED,
        TICKET_SERVED,
        TICKET_NO_SHOW,
        TICKET_CANCELLED
    }
}
