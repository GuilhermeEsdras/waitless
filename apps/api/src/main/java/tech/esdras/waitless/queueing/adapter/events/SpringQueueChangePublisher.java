package tech.esdras.waitless.queueing.adapter.events;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.queueing.application.QueueChangePublisher;
import tech.esdras.waitless.queueing.domain.QueueChange;

/**
 * Hands the change to Spring Modulith, which stores it in the event publication registry in the same
 * transaction (the transactional outbox) and delivers it to listeners after commit.
 */
@Component
class SpringQueueChangePublisher implements QueueChangePublisher {

    private final ApplicationEventPublisher events;

    SpringQueueChangePublisher(ApplicationEventPublisher events) {
        this.events = events;
    }

    @Override
    public void publish(QueueChange change) {
        events.publishEvent(change);
    }
}
