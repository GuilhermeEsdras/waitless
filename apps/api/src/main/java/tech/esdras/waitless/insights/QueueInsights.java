package tech.esdras.waitless.insights;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** Live per-queue service pace estimated by the Kafka Streams topology. */
public interface QueueInsights {

    Optional<Integer> averageServiceSeconds(UUID queueId);

    Map<UUID, Integer> averageServiceSeconds(Collection<UUID> queueIds);
}
