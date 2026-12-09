package tech.esdras.waitless.queueing;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Public read API of queueing for downstream modules such as notifications. */
public interface Tickets {

    Optional<ActiveTicket> findByToken(String token);

    /** Waiting ticket numbers in queue order for the queue's current service day. */
    List<String> waitingNumbers(UUID queueId);

    record ActiveTicket(UUID queueId, String queueCode, String queueName, String number, boolean closed) {}
}
