package tech.esdras.waitless.realtime

import java.util.UUID

/** Live viewer count per queue from currently open SSE streams. */
interface QueuePresence {
    fun viewersFor(queueId: UUID): Int

    fun viewersForAll(queueIds: Collection<UUID>): Map<UUID, Int>
}
