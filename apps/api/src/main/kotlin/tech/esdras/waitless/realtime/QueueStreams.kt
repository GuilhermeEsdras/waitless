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
 * thousands of idle viewers cost little memory.
 */
@Component
class QueueStreams {

    private val log = LoggerFactory.getLogger(javaClass)
    private val viewers = ConcurrentHashMap<UUID, MutableSet<SseEmitter>>()

    fun open(queueId: UUID): SseEmitter {
        val emitter = SseEmitter(0L)
        val set = viewers.computeIfAbsent(queueId) { CopyOnWriteArraySet() }
        set += emitter
        val remove = { set -= emitter }
        emitter.onCompletion(remove)
        emitter.onTimeout(remove)
        emitter.onError { remove() }
        // Tells the browser to retry after 2 s if the connection drops, and confirms the stream is open.
        emitter.send(SseEmitter.event().reconnectTime(2_000).comment("open"))
        return emitter
    }

    fun broadcast(update: QueueUpdate) {
        val set = viewers[update.queueId] ?: return
        val event = SseEmitter.event().id(update.sequence.toString()).name("queue").data(update)
        set.forEach { emitter ->
            try {
                emitter.send(event)
            } catch (e: Exception) {
                set -= emitter
                log.debug("Dropped a closed stream for queue {}", update.queueId)
            }
        }
    }

    fun viewerCount(): Int = viewers.values.sumOf { it.size }

    /** A comment every 20 s keeps proxies from closing idle connections. */
    @Scheduled(fixedRate = 20_000)
    fun heartbeat() {
        viewers.forEach { (_, set) ->
            set.forEach { emitter ->
                try {
                    emitter.send(SseEmitter.event().comment("hb"))
                } catch (e: Exception) {
                    set -= emitter
                }
            }
        }
        viewers.entries.removeIf { it.value.isEmpty() }
    }
}
