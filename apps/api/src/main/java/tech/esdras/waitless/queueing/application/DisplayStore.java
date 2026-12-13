package tech.esdras.waitless.queueing.application;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.queueing.domain.PairingCode;
import tech.esdras.waitless.queueing.domain.QueueCode;

/** Port: TV boards, waiting to be paired or paired to one queue. */
public interface DisplayStore {

    /** A TV as it reads itself with its token. A paired TV whose queue was archived is not found. */
    record DisplayState(
            UUID id,
            @Nullable PairingCode pairingCode,
            @Nullable Instant pairingExpiresAt,
            @Nullable QueueCode queueCode) {}

    record PairedDisplay(
            UUID id, Instant pairedAt, @Nullable Instant lastSeenAt) {}

    /** Inserts a TV waiting for staff. False when the code is taken; the caller tries another one. */
    boolean insertPending(UUID id, byte[] tokenHash, PairingCode code, Instant expiresAt);

    void deleteExpiredPairings(Instant now);

    Optional<DisplayState> findByToken(byte[] tokenHash);

    void touch(UUID id, Instant now);

    /** Binds the TV still waiting with this code, if it has not expired. Empty when there is none. */
    Optional<UUID> pair(PairingCode code, UUID queueId, Instant now);

    int countPaired(UUID queueId);

    List<PairedDisplay> paired(UUID queueId);

    boolean unpair(UUID queueId, UUID displayId);
}
