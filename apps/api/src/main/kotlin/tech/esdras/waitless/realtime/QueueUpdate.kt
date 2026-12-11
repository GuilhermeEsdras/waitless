package tech.esdras.waitless.realtime

import java.time.Instant
import java.util.UUID

/** What a browser receives for each queue event. Tickets appear as numbers only. */
data class QueueUpdate(
    val queueId: UUID,
    val sequence: Long,
    val type: String,
    val number: String?,
    val desk: String?,
    val occurredAt: Instant,
)

/** Live viewer count pushed when someone opens or closes a public queue stream. */
data class ViewerCount(
    val queueId: UUID,
    val viewers: Int,
)

/** Live service-pace estimate pushed when the insights topology publishes QueueStats. */
data class QueueStatsUpdate(
    val queueId: UUID,
    val averageServiceSeconds: Int,
    val sampleCount: Int,
    val updatedAt: Instant,
)
