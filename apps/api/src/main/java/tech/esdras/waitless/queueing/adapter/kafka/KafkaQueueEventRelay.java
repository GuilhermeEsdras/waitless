package tech.esdras.waitless.queueing.adapter.kafka;

import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.contracts.events.v1.QueueClosed;
import tech.esdras.waitless.contracts.events.v1.QueueEvent;
import tech.esdras.waitless.contracts.events.v1.QueueOpened;
import tech.esdras.waitless.contracts.events.v1.QueuePaused;
import tech.esdras.waitless.contracts.events.v1.TicketCalled;
import tech.esdras.waitless.contracts.events.v1.TicketCancelled;
import tech.esdras.waitless.contracts.events.v1.TicketIssued;
import tech.esdras.waitless.contracts.events.v1.TicketMarkedNoShow;
import tech.esdras.waitless.contracts.events.v1.TicketRecalled;
import tech.esdras.waitless.contracts.events.v1.TicketServed;
import tech.esdras.waitless.queueing.domain.QueueChange;

/**
 * Sends each stored {@link QueueChange} to Kafka after commit, keyed by queue so one queue's events
 * stay in order on one partition. The registry marks the event done only when Kafka acknowledges it,
 * and resubmits it otherwise: delivery is at least once.
 */
@Component
class KafkaQueueEventRelay {

    static final String TOPIC = "waitless.queue.events.v1";

    private final KafkaTemplate<String, QueueEvent> kafka;

    KafkaQueueEventRelay(KafkaTemplate<String, QueueEvent> kafka) {
        this.kafka = kafka;
    }

    @ApplicationModuleListener
    void on(QueueChange change) throws ExecutionException, InterruptedException, TimeoutException {
        kafka.send(TOPIC, change.queueId().toString(), toAvro(change)).get(30, TimeUnit.SECONDS);
    }

    static QueueEvent toAvro(QueueChange change) {
        Object payload = switch (change.kind()) {
            case QUEUE_OPENED -> new QueueOpened();
            case QUEUE_PAUSED -> new QueuePaused();
            case QUEUE_CLOSED -> new QueueClosed();
            case TICKET_ISSUED -> new TicketIssued(change.number());
            case TICKET_CALLED -> new TicketCalled(change.number(), change.desk());
            case TICKET_RECALLED -> new TicketRecalled(change.number(), change.desk());
            case TICKET_SERVED -> new TicketServed(change.number());
            case TICKET_NO_SHOW -> new TicketMarkedNoShow(change.number());
            case TICKET_CANCELLED -> new TicketCancelled(change.number());
        };
        return QueueEvent.newBuilder()
                .setEventId(change.eventId())
                .setQueueId(change.queueId())
                .setOrganizationId(change.organizationId())
                .setSequence(change.sequence())
                .setOccurredAt(change.occurredAt())
                .setPayload(payload)
                .build();
    }
}
