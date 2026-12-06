package tech.esdras.waitless.queueing.application;

import java.util.Optional;
import java.util.UUID;
import tech.esdras.waitless.queueing.domain.Queue;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;

public interface QueueStore {

    void insert(Queue queue, byte[] staffKeyHash);

    Optional<Queue> findByCode(QueueCode code);

    boolean staffKeyMatches(QueueCode code, byte[] staffKeyHash);

    /**
     * Bumps the queue's sequence and returns the new value. It locks the queue row until commit,
     * so sequences follow commit order.
     */
    long nextSequence(UUID queueId);

    void updateStatus(UUID queueId, QueueStatus status);

    UUID findOrganization(UUID queueId);
}
