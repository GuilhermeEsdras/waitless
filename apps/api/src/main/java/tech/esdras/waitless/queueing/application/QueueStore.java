package tech.esdras.waitless.queueing.application;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.queueing.domain.Queue;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;

/** Queues that are not archived. An archived queue is never found, by code or otherwise. */
public interface QueueStore {

    /** A null staff key hash means the queue has no staff link: its staff sign in. */
    void insert(Queue queue, byte @Nullable [] staffKeyHash);

    Optional<Queue> findByCode(QueueCode code);

    boolean staffKeyMatches(QueueCode code, byte[] staffKeyHash);

    boolean hasStaffKey(UUID queueId);

    /**
     * Bumps the queue's sequence and returns the new value. It locks the queue row until commit,
     * so sequences follow commit order.
     */
    long nextSequence(UUID queueId);

    void updateStatus(UUID queueId, QueueStatus status);

    UUID findOrganization(UUID queueId);

    void rename(UUID queueId, String name);

    void archive(UUID queueId);

    /** Moves a queue and every ticket it ever issued to another organization and location. */
    void moveTo(UUID queueId, UUID organizationId, UUID locationId);

    int countInOrganization(UUID organizationId);

    /** Ticket letters already used by queues at this location. */
    List<Character> prefixesAt(UUID locationId);

    /** Replaces the pre-registered desk names for a queue in display order. */
    void replaceDesks(UUID queueId, List<String> desks);
}
