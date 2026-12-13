package tech.esdras.waitless.realtime

import org.springframework.kafka.annotation.KafkaListener
import org.springframework.stereotype.Component
import tech.esdras.waitless.contracts.events.v1.QueueStats

/**
 * Reads live queue statistics computed by Kafka Streams and pushes them to connected viewers,
 * staff consoles, and TV boards as SSE "stats" events.
 */
@Component
class QueueStatsConsumer(
    private val streams: QueueStreams,
) {
    @KafkaListener(
        topics = ["waitless.queue.stats.v1"],
        groupId = "\${waitless.realtime.group-id}-stats",
        properties = ["auto.offset.reset=latest"],
    )
    fun on(stats: QueueStats) {
        streams.broadcastStats(
            QueueStatsUpdate(
                queueId = stats.queueId,
                averageServiceSeconds = stats.averageServiceSeconds,
                sampleCount = stats.sampleCount,
                updatedAt = stats.updatedAt,
            ),
        )
    }
}
