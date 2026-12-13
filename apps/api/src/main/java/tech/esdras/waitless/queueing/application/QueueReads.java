package tech.esdras.waitless.queueing.application;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.TicketStatus;

/** Read models shaped for each screen. Customer views never carry another customer's data. */
public interface QueueReads {

    Optional<Board> board(QueueCode code);

    Optional<Console> console(QueueCode code);

    Optional<TicketView> ticket(String token);

    /** Every queue of an organization that is not archived, for the owner's dashboard. */
    List<QueueSummary> inOrganization(UUID organizationId);

    /** Closed tickets across all active queues of an organization, newest first. */
    List<ActivityItem> recentInOrganization(UUID organizationId, ActivityFilter filter, int limit);

    /** One row per day up to today, oldest first, including days without tickets. */
    List<DaySummary> daysInOrganization(UUID organizationId, int days);

    record Board(
            String queueId,
            String code,
            String name,
            QueueStatus status,
            long sequence,
            List<Called> nowServing,
            List<String> waiting,
            int servedToday,
            int viewers,
            @Nullable Integer averageServiceSeconds) {}

    record Called(String number, @Nullable String desk, Instant calledAt) {}

    /** {@code guest} is true for a queue made at /new that no business has claimed yet. */
    record Console(
            Board board,
            List<Waiting> waiting,
            boolean guest,
            List<String> desks,
            List<RecentTicket> recent,
            int viewers) {}

    record QueueSummary(
            String code,
            String name,
            String prefix,
            QueueStatus status,
            @Nullable String locationId,
            int waiting,
            int servedToday,
            boolean staffLink,
            List<String> desks,
            int viewers,
            @Nullable Integer averageServiceSeconds,
            List<Called> nowServing) {}

    /** Narrows the activity feed. {@code before} is the close time of the last row already shown. */
    record ActivityFilter(
            @Nullable QueueCode queue,
            @Nullable TicketStatus status,
            @Nullable Instant before) {

        public static final ActivityFilter NONE = new ActivityFilter(null, null, null);
    }

    record DaySummary(
            LocalDate day,
            int issued,
            int served,
            int noShow,
            int cancelled,
            @Nullable Integer averageWaitSeconds,
            @Nullable Integer averageServiceSeconds) {}

    /** The printed poster: the queue, its business ({@code placeName}) and the language it speaks. */
    record QueueCard(
            String code,
            String name,
            String prefix,
            @Nullable String placeName,
            @Nullable String language) {}

    record Waiting(String number, @Nullable String firstName, Instant issuedAt) {}

    record RecentTicket(
            String number,
            @Nullable String firstName,
            TicketStatus status,
            @Nullable String desk,
            Instant issuedAt,
            @Nullable Instant calledAt,
            @Nullable Instant closedAt) {}

    record ActivityItem(
            String queueCode,
            String queueName,
            String number,
            @Nullable String firstName,
            TicketStatus status,
            @Nullable String desk,
            Instant issuedAt,
            @Nullable Instant calledAt,
            @Nullable Instant closedAt) {}

    record TicketView(
            String number,
            TicketStatus status,
            String queueId,
            String queueCode,
            String queueName,
            QueueStatus queueStatus,
            int ahead,
            @Nullable String desk,
            Instant issuedAt,
            @Nullable Instant calledAt,
            @Nullable Integer averageServiceSeconds) {}
}
