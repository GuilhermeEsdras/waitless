package tech.esdras.waitless.realtime

import org.slf4j.LoggerFactory
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Component
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArraySet

/**
 * Open SSE connections, grouped by queue. Each connection is parked on a virtual thread, so
 * thousands of idle viewers cost little memory. Viewer streams ("viewer") are counted for
 * live presence while staff consoles and TV boards are excluded.
 */
@Component
class QueueStreams : QueuePresence {

    private class Connection(val emitter: SseEmitter, val role: String)

    private val log = LoggerFactory.getLogger(javaClass)
    private val viewers = ConcurrentHashMap<UUID, MutableSet<Connection>>()

    fun open(queueId: UUID, role: String = "viewer"): SseEmitter {
        val normalizedRole = when (role) {
            "staff", "display" -> role
            else -> "viewer"
        }
        val emitter = SseEmitter(0L)
        val connection = Connection(emitter, normalizedRole)
        val set = viewers.computeIfAbsent(queueId) { CopyOnWriteArraySet() }
        set += connection
        val remove = {
            if (set.remove(connection) && normalizedRole == "viewer") {
                broadcastViewers(queueId, set)
            }
        }
        emitter.onCompletion(remove)
        emitter.onTimeout(remove)
        emitter.onError { remove() }
        // Tells the browser to retry after 2 s if the connection drops, and confirms the stream is open.
        emitter.send(SseEmitter.event().reconnectTime(2_000).comment("open"))
        if (normalizedRole == "viewer") {
            broadcastViewers(queueId, set)
        }
        return emitter
    }

    fun broadcast(update: QueueUpdate) {
        val set = viewers[update.queueId] ?: return
        sendToSet(update.queueId, set, SseEmitter.event().id(update.sequence.toString()).name("queue").data(update))
    }

    fun broadcastStats(stats: QueueStatsUpdate) {
        val set = viewers[stats.queueId] ?: return
        sendToSet(stats.queueId, set, SseEmitter.event().name("stats").data(stats))
    }

    private fun sendToSet(queueId: UUID, set: MutableSet<Connection>, event: SseEmitter.SseEventBuilder) {
        var viewerDropped = false
        set.forEach { connection ->
            try {
                connection.emitter.send(event)
            } catch (e: Exception) {
                if (set.remove(connection) && connection.role == "viewer") {
                    viewerDropped = true
                }
                log.debug("Dropped a closed stream for queue {}", queueId)
            }
        }
        if (viewerDropped) {
            broadcastViewers(queueId, set)
        }
    }

    override fun viewersFor(queueId: UUID): Int = viewers[queueId]?.count { it.role == "viewer" } ?: 0

    override fun viewersForAll(queueIds: Collection<UUID>): Map<UUID, Int> = queueIds.associateWith { viewersFor(it) }

    fun viewerCount(): Int = viewers.values.sumOf { it.size }

    /** A comment every 20 s keeps proxies from closing idle connections. */
    @Scheduled(fixedRate = 20_000)
    fun heartbeat() {
        viewers.forEach { (queueId, set) ->
            var viewerDropped = false
            set.forEach { connection ->
                try {
                    connection.emitter.send(SseEmitter.event().comment("hb"))
                } catch (e: Exception) {
                    if (set.remove(connection) && connection.role == "viewer") {
                        viewerDropped = true
                    }
                }
            }
            if (viewerDropped && set.isNotEmpty()) {
                broadcastViewers(queueId, set)
            }
        }
        viewers.entries.removeIf { it.value.isEmpty() }
    }

    private fun broadcastViewers(queueId: UUID, set: MutableSet<Connection>) {
        if (set.isEmpty()) return
        val count = set.count { it.role == "viewer" }
        val event = SseEmitter.event().name("viewers").data(ViewerCount(queueId, count))
        set.forEach { connection ->
            try {
                connection.emitter.send(event)
            } catch (e: Exception) {
                set.remove(connection)
            }
        }
    }
}
