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
