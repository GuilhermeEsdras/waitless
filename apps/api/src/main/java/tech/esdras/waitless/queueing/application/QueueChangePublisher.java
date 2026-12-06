package tech.esdras.waitless.queueing.application;

import tech.esdras.waitless.queueing.domain.QueueChange;

public interface QueueChangePublisher {

    /** Must be called inside the transaction: the event is stored with the change and sent after commit. */
    void publish(QueueChange change);
}
