package tech.esdras.waitless.realtime

import org.springframework.kafka.annotation.KafkaListener
import org.springframework.stereotype.Component
import tech.esdras.waitless.contracts.events.v1.QueueClosed
import tech.esdras.waitless.contracts.events.v1.QueueEvent
import tech.esdras.waitless.contracts.events.v1.QueueOpened
import tech.esdras.waitless.contracts.events.v1.QueuePaused
import tech.esdras.waitless.contracts.events.v1.TicketCalled
import tech.esdras.waitless.contracts.events.v1.TicketCancelled
import tech.esdras.waitless.contracts.events.v1.TicketIssued
import tech.esdras.waitless.contracts.events.v1.TicketMarkedNoShow
import tech.esdras.waitless.contracts.events.v1.TicketRecalled
import tech.esdras.waitless.contracts.events.v1.TicketServed
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * Reads queue events and forwards them to the queue's viewers. Every instance uses its own consumer
 * group, so each one sees every event (a broadcast). Delivery is at least once: an event whose
 * sequence was already forwarded is ignored.
 */
@Component
class QueueEventsConsumer(private val streams: QueueStreams) {

    private val lastSequence = ConcurrentHashMap<UUID, Long>()

    @KafkaListener(
        topics = ["waitless.queue.events.v1"],
        groupId = "\${waitless.realtime.group-id}",
        properties = ["auto.offset.reset=latest"],
    )
    fun on(event: QueueEvent) {
        val queueId = event.queueId
        val seen = lastSequence[queueId]
        if (seen != null && event.sequence <= seen) return
        lastSequence[queueId] = event.sequence
        streams.broadcast(event.toUpdate())
    }

    private fun QueueEvent.toUpdate(): QueueUpdate {
        val (type, number, desk) = when (val p = payload) {
            is QueueOpened -> Triple("QUEUE_OPENED", null, null)
            is QueuePaused -> Triple("QUEUE_PAUSED", null, null)
            is QueueClosed -> Triple("QUEUE_CLOSED", null, null)
            is TicketIssued -> Triple("TICKET_ISSUED", p.number, null)
            is TicketCalled -> Triple("TICKET_CALLED", p.number, p.desk)
            is TicketRecalled -> Triple("TICKET_RECALLED", p.number, p.desk)
            is TicketServed -> Triple("TICKET_SERVED", p.number, null)
            is TicketMarkedNoShow -> Triple("TICKET_NO_SHOW", p.number, null)
            is TicketCancelled -> Triple("TICKET_CANCELLED", p.number, null)
            else -> Triple("UNKNOWN", null, null)
        }
        return QueueUpdate(queueId, sequence, type, number, desk, occurredAt)
    }
}
