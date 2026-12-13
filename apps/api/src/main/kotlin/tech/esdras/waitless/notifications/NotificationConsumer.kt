package tech.esdras.waitless.notifications

import org.slf4j.LoggerFactory
import org.springframework.kafka.annotation.BackOff
import org.springframework.kafka.annotation.DltHandler
import org.springframework.kafka.annotation.KafkaListener
import org.springframework.kafka.annotation.RetryableTopic
import org.springframework.kafka.retrytopic.SameIntervalTopicReuseStrategy
import org.springframework.kafka.support.KafkaHeaders
import org.springframework.messaging.handler.annotation.Header
import org.springframework.stereotype.Component
import tech.esdras.waitless.contracts.events.v1.QueueEvent
import java.util.concurrent.atomic.AtomicInteger

/**
 * Consumes queue events independently from realtime and delivers Web Push notifications.
 * Transient push failures go through a single retry topic before landing in the DLT so slow
 * or unavailable push services never block the queue.
 */
@Component
class NotificationConsumer(
    private val service: NotificationService,
) {
    private val log = LoggerFactory.getLogger(javaClass)
    val dltCount = AtomicInteger()

    @RetryableTopic(
        attempts = "\${waitless.notifications.retry-attempts:3}",
        backOff = BackOff(delayString = "\${waitless.notifications.retry-delay-ms:5000}"),
        sameIntervalTopicReuseStrategy = SameIntervalTopicReuseStrategy.SINGLE_TOPIC,
        retryTopicSuffix = ".notifications.retry",
        dltTopicSuffix = ".notifications.dlt",
        numPartitions = "2",
        replicationFactor = "-1",
        include = [RetryableDeliveryException::class],
    )
    @KafkaListener(topics = ["waitless.queue.events.v1"], groupId = "waitless-notifications")
    fun on(
        event: QueueEvent,
        @Header(KafkaHeaders.RECEIVED_TOPIC) topic: String,
    ) {
        service.handle(event, isRetry = topic != "waitless.queue.events.v1")
    }

    @DltHandler
    fun onDeadLetter(event: QueueEvent) {
        dltCount.incrementAndGet()
        log.error(
            "Push delivery permanently failed after retries for queue {} sequence {} ({})",
            event.queueId,
            event.sequence,
            event.payload?.javaClass?.simpleName,
        )
    }
}
