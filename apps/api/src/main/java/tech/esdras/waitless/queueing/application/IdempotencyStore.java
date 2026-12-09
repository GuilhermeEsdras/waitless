package tech.esdras.waitless.queueing.application;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Remembers the result of a command by its {@code Idempotency-Key}, so a retry repeats the first answer. */
public interface IdempotencyStore {

    /** Claims the key. False means an earlier request owns it; that one has committed by the time this returns. */
    boolean claim(String scope, String key);

    Optional<UUID> result(String scope, String key);

    void complete(String scope, String key, UUID resultId);

    /** Removes old idempotency entries past the retention window. */
    int deleteOlderThan(Instant cutoff);
}
