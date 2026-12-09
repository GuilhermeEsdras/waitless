package tech.esdras.waitless.queueing.domain;

import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import java.time.ZoneId;
import java.util.UUID;

/** A queue's identity and settings. Its tickets live in their own table, ordered by number. */
public record Queue(UUID id, UUID organizationId, String name, char prefix, QueueCode code, QueueStatus status, long sequence, ZoneId timeZone) {

    public void requireOpen() {
        if (status != QueueStatus.OPEN) {
            throw new DomainException(ErrorCode.QUEUE_NOT_OPEN, "Queue " + code + " is " + status);
        }
    }

    public QueueChange.Kind changeTo(QueueStatus target) {
        return switch (target) {
            case OPEN -> QueueChange.Kind.QUEUE_OPENED;
            case PAUSED -> QueueChange.Kind.QUEUE_PAUSED;
            case CLOSED -> QueueChange.Kind.QUEUE_CLOSED;
        };
    }
}
