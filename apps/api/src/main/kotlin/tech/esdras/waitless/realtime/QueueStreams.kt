package tech.esdras.waitless.realtime

import org.slf4j.LoggerFactory
import org.springframework.http.MediaType
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Component
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter
import tools.jackson.databind.json.JsonMapper
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArraySet

/**
 * Open SSE connections, grouped by queue. Each connection is parked on a virtual thread, so
 * thousands of idle viewers cost little memory. Viewer streams ("viewer") are counted for
 * live presence while staff consoles and TV boards are excluded.
 *
 * The count goes out at most once a second per queue. Sending it on every arrival would cost one
 * message per person already there, so a crowd of a thousand would mean half a million messages.
 */
@Component
class QueueStreams(
    private val json: JsonMapper,
) : QueuePresence {
    private class Connection(
        val emitter: SseEmitter,
        val role: String,
    )

    private val log = LoggerFactory.getLogger(javaClass)
    private val viewers = ConcurrentHashMap<UUID, MutableSet<Connection>>()
    private val countChanged: MutableSet<UUID> = ConcurrentHashMap.newKeySet()

    fun open(
        queueId: UUID,
        role: String = "viewer",
    ): SseEmitter {
        val normalizedRole =
            when (role) {
                "staff", "display" -> role
                else -> "viewer"
            }
        val emitter = SseEmitter(0L)
        val connection = Connection(emitter, normalizedRole)
        // Added inside compute, so the cleanup in heartbeat() can never drop the set in between.
        val set = viewers.compute(queueId) { _, current -> (current ?: CopyOnWriteArraySet()).apply { add(connection) } }!!
        val remove = {
            if (set.remove(connection) && normalizedRole == "viewer") {
                countChanged += queueId
            }
        }
        emitter.onCompletion(remove)
        emitter.onTimeout(remove)
        emitter.onError { remove() }
        // Tells the browser to retry after 2 s if the connection drops, and confirms the stream is open.
        emitter.send(SseEmitter.event().reconnectTime(2_000).comment("open"))
        // Staff and TVs need the current count too when they connect.
        countChanged += queueId
        return emitter
    }

    fun broadcast(update: QueueUpdate) {
        val set = viewers[update.queueId] ?: return
        sendToSet(
            update.queueId,
            set,
            SseEmitter
                .event()
                .id(update.sequence.toString())
                .name("queue")
                .json(update),
        )
    }

    fun broadcastStats(stats: QueueStatsUpdate) {
        val set = viewers[stats.queueId] ?: return
        sendToSet(stats.queueId, set, SseEmitter.event().name("stats").json(stats))
    }

    /** Serialized here, once per message. Passing the object would serialize it again for every connection. */
    private fun SseEmitter.SseEventBuilder.json(body: Any) = data(json.writeValueAsString(body), MediaType.APPLICATION_JSON)

    private fun sendToSet(
        queueId: UUID,
        set: MutableSet<Connection>,
        event: SseEmitter.SseEventBuilder,
    ) {
        // Built once: every build() adds another blank line to the same event, so building it per
        // connection sent the thousandth viewer a thousand of them.
        val message = event.build()
        set.forEach { connection ->
            try {
                connection.emitter.send(message)
            } catch (e: Exception) {
                if (set.remove(connection) && connection.role == "viewer") countChanged += queueId
                log.debug("Dropped a closed stream for queue {}", queueId)
            }
        }
    }

    override fun viewersFor(queueId: UUID): Int = viewers[queueId]?.count { it.role == "viewer" } ?: 0

    override fun viewersForAll(queueIds: Collection<UUID>): Map<UUID, Int> = queueIds.associateWith { viewersFor(it) }

    fun viewerCount(): Int = viewers.values.sumOf { it.size }

    /** A comment every 20 s keeps proxies from closing idle connections. */
    @Scheduled(fixedRate = 20_000)
    fun heartbeat() {
        viewers.forEach { (queueId, set) ->
            sendToSet(queueId, set, SseEmitter.event().comment("hb"))
        }
        viewers.keys.forEach { queueId -> viewers.computeIfPresent(queueId) { _, set -> set.ifEmpty { null } } }
    }

    /** Sends the new viewer count of every queue where someone came or went since the last run. */
    @Scheduled(fixedDelay = 1_000)
    fun broadcastViewerCounts() {
        countChanged.toList().forEach { queueId ->
            countChanged -= queueId
            val set = viewers[queueId] ?: return@forEach
            sendToSet(queueId, set, SseEmitter.event().name("viewers").json(ViewerCount(queueId, viewersFor(queueId))))
        }
    }
}
