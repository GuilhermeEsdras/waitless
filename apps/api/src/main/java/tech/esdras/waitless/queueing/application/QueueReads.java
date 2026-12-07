package tech.esdras.waitless.queueing.application;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.TicketStatus;

/** Read models shaped for each screen. Customer views never carry another customer's data. */
public interface QueueReads {

    Optional<Board> board(QueueCode code);

    Optional<Console> console(QueueCode code);

    Optional<TicketView> ticket(String token);

    record Board(String queueId, String code, String name, QueueStatus status, long sequence, List<Called> nowServing,
                 List<String> waiting, int servedToday) {}

    record Called(String number, @Nullable String desk, Instant calledAt) {}

    record Console(Board board, List<Waiting> waiting) {}

    record Waiting(String number, @Nullable String firstName, Instant issuedAt) {}

    record TicketView(String number, TicketStatus status, String queueId, String queueCode, String queueName,
                      QueueStatus queueStatus, int ahead, @Nullable String desk, Instant issuedAt, @Nullable Instant calledAt) {}
}
