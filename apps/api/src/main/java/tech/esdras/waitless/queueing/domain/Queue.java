package tech.esdras.waitless.queueing.domain;

import java.time.ZoneId;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

/**
 * A queue's identity and settings. Its tickets live in their own table, ordered by number. A queue
 * made at /new before sign-in has no location until an owner claims it.
 */
public record Queue(
        UUID id,
        UUID organizationId,
        @Nullable UUID locationId,
        String name,
        char prefix,
        QueueCode code,
        QueueStatus status,
        long sequence,
        ZoneId timeZone) {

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
