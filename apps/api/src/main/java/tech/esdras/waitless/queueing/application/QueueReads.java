package tech.esdras.waitless.queueing.application;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import tech.esdras.waitless.queueing.domain.QueueCode;

/** Read models shaped for each screen. Customer views never carry another customer's data. */
public interface QueueReads {

    Optional<Board> board(QueueCode code);

    Optional<Console> console(QueueCode code);

    Optional<TicketView> ticket(String token);

    record Board(String queueId, String code, String name, String status, long sequence, List<Called> nowServing,
                 List<String> waiting, int servedToday) {}

    record Called(String number, String desk, Instant calledAt) {}

    record Console(Board board, List<Waiting> waiting) {}

    record Waiting(String number, String firstName, Instant issuedAt) {}

    record TicketView(String number, String status, String queueId, String queueCode, String queueName, String queueStatus,
                      int ahead, String desk, Instant issuedAt, Instant calledAt) {}
}
