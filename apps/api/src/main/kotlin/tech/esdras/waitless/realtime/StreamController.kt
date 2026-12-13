package tech.esdras.waitless.realtime

import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter
import java.util.UUID

@RestController
@RequestMapping("/api/streams")
class StreamController(
    private val streams: QueueStreams,
) {
    /** Live updates for one queue. Clients load the board snapshot first, then apply events by sequence. */
    @GetMapping("/queues/{queueId}", produces = [MediaType.TEXT_EVENT_STREAM_VALUE])
    fun queue(
        @PathVariable queueId: UUID,
        @RequestParam(required = false, defaultValue = "viewer") role: String,
    ): SseEmitter = streams.open(queueId, role)
}
