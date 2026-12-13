package tech.esdras.waitless.queueing.application;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import java.util.function.Function;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.organizations.Organizations;
import tech.esdras.waitless.queueing.domain.Queue;
import tech.esdras.waitless.queueing.domain.QueueChange;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueuePolicy;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.Ticket;
import tech.esdras.waitless.queueing.domain.TicketNumber;

/**
 * Every command that changes a queue. Each one runs in one transaction, bumps the queue's sequence
 * and publishes exactly one {@link QueueChange}.
 */
public final class QueueCommands {

    private static final ZoneId DEFAULT_ZONE = ZoneId.of("America/Sao_Paulo");

    private final QueueStore queues;
    private final TicketStore tickets;
    private final IdempotencyStore idempotency;
    private final QueueChangePublisher publisher;
    private final Organizations organizations;
    private final UnitOfWork unitOfWork;
    private final Tokens tokens;
    private final Clock clock;

    public QueueCommands(
            QueueStore queues,
            TicketStore tickets,
            IdempotencyStore idempotency,
            QueueChangePublisher publisher,
            Organizations organizations,
            UnitOfWork unitOfWork,
            Tokens tokens,
            Clock clock) {
        this.queues = queues;
        this.tickets = tickets;
        this.idempotency = idempotency;
        this.publisher = publisher;
        this.organizations = organizations;
        this.unitOfWork = unitOfWork;
        this.tokens = tokens;
        this.clock = clock;
    }

    public record CreatedQueue(UUID queueId, QueueCode code, String name, String staffKey) {}

    public record IssuedTicket(String token, TicketNumber number, QueueCode queueCode) {}

    public CreatedQueue createQueue(String rawName, String rawPrefix) {
        return createQueue(rawName, rawPrefix, QueueCode.random());
    }

    public CreatedQueue createQueue(String rawName, String rawPrefix, QueueCode code) {
        var name = QueuePolicy.name(rawName);
        var prefix = QueuePolicy.prefix(rawPrefix);
        var staffKey = tokens.randomSecret();
        return unitOfWork.inTransaction(() -> {
            var organizationId = organizations.createGuest(name);
            var queue = new Queue(
                    UUID.randomUUID(), organizationId, null, name, prefix, code, QueueStatus.OPEN, 0, DEFAULT_ZONE);
            queues.insert(queue, Tokens.hash(staffKey));
            publish(queue, QueueChange.Kind.QUEUE_OPENED, null, null);
            return new CreatedQueue(queue.id(), code, name, staffKey);
        });
    }

    /** Takes a ticket. The same idempotency key always returns the same ticket and link. */
    public IssuedTicket takeTicket(QueueCode code, String idempotencyKey, String rawFirstName) {
        var key = requireKey(idempotencyKey);
        var firstName = QueuePolicy.firstName(rawFirstName);
        return unitOfWork.inTransaction(() -> {
            var queue = queue(code);
            var scope = "take:" + queue.id();
            var token = tokens.ticketToken(queue.id(), key);
            if (!idempotency.claim(scope, key)) {
                var ticket = idempotency
                        .result(scope, key)
                        .flatMap(tickets::findById)
                        .orElseThrow(() -> new DomainException(ErrorCode.TICKET_NOT_FOUND, "Ticket not found"));
                return new IssuedTicket(token, ticket.number(), code);
            }
            queue.requireOpen();
            var today = today(queue);
            if (tickets.countWaiting(queue.id(), today) >= QueuePolicy.MAX_WAITING) {
                throw new DomainException(ErrorCode.QUEUE_FULL, "Queue " + code + " is full");
            }
            var number = new TicketNumber(queue.prefix(), tickets.issueNumber(queue.id(), today));
            var ticketId = UUID.randomUUID();
            tickets.insert(new TicketStore.NewTicket(
                    ticketId,
                    queue.organizationId(),
                    queue.id(),
                    today,
                    number,
                    Tokens.hash(token),
                    firstName,
                    clock.instant()));
            idempotency.complete(scope, key, ticketId);
            publish(queue, QueueChange.Kind.TICKET_ISSUED, number, null);
            return new IssuedTicket(token, number, code);
        });
    }

    /** Calls the lowest waiting number. Two desks calling at once get two different tickets. */
    public java.util.Optional<TicketNumber> callNext(QueueCode code, String idempotencyKey, String rawDesk) {
        var key = requireKey(idempotencyKey);
        var desk = QueuePolicy.desk(rawDesk);
        return unitOfWork.inTransaction(() -> {
            var queue = queue(code);
            var scope = "call:" + queue.id();
            if (!idempotency.claim(scope, key)) {
                return idempotency.result(scope, key).flatMap(tickets::findById).map(Ticket::number);
            }
            var next = tickets.lockNextWaiting(queue.id(), today(queue));
            next.ifPresent(ticket -> {
                var kind = ticket.call(desk, clock.instant());
                tickets.update(ticket);
                idempotency.complete(scope, key, ticket.id());
                publish(queue, kind, ticket.number(), desk);
            });
            return next.map(Ticket::number);
        });
    }

    public void recall(QueueCode code, TicketNumber number) {
        changeByNumber(code, number, ticket -> ticket.recall(clock.instant()));
    }

    public void serve(QueueCode code, TicketNumber number) {
        changeByNumber(code, number, ticket -> ticket.serve(clock.instant()));
    }

    public void markNoShow(QueueCode code, TicketNumber number) {
        changeByNumber(code, number, ticket -> ticket.markNoShow(clock.instant()));
    }

    public void cancelByStaff(QueueCode code, TicketNumber number) {
        changeByNumber(code, number, ticket -> ticket.cancel(clock.instant()));
    }

    /** "Leave the line", from the customer's own ticket link. */
    public void cancelByToken(String token) {
        unitOfWork.inTransaction(() -> {
            var ticket = tickets.lockByTokenHash(Tokens.hash(token))
                    .orElseThrow(() -> new DomainException(ErrorCode.TICKET_NOT_FOUND, "Ticket not found"));
            if (ticket.status().isClosed()) {
                return null;
            }
            var kind = ticket.cancel(clock.instant());
            tickets.update(ticket);
            var queueSequence = queues.nextSequence(ticket.queueId());
            publisher.publish(new QueueChange(
                    UUID.randomUUID(),
                    ticket.queueId(),
                    organizationOf(ticket),
                    queueSequence,
                    clock.instant(),
                    kind,
                    ticket.number().label(),
                    null));
            return null;
        });
    }

    public void changeStatus(QueueCode code, QueueStatus status) {
        unitOfWork.inTransaction(() -> {
            var queue = queue(code);
            if (queue.status() == status) {
                return null;
            }
            queues.updateStatus(queue.id(), status);
            publish(queue, queue.changeTo(status), null, null);
            return null;
        });
    }

    /**
     * Lets a staff command through when the caller holds the queue's staff link, or is signed in as
     * a member of the queue's organization whose role runs queues. A queue that is not found and a
     * wrong key answer differently, but neither tells a stranger anything about the organization.
     */
    public void requireStaff(QueueCode code, Staff staff) {
        if (staff.superadmin()) {
            queue(code);
            return;
        }
        if (staff.hasKey()
                && queues.staffKeyMatches(code, Tokens.hash(staff.staffKey().strip()))) {
            return;
        }
        if (staff.accountId() != null) {
            var queue = queue(code);
            var role = organizations.roleOf(queue.organizationId(), staff.accountId());
            if (role.isPresent() && role.get().canRunQueues()) {
                return;
            }
            if (!staff.hasKey()) {
                throw new DomainException(ErrorCode.NO_QUEUE_ACCESS, "This account is not on this queue's team");
            }
        }
        throw new DomainException(ErrorCode.STAFF_KEY_INVALID, "Staff key is missing or wrong");
    }

    private void changeByNumber(QueueCode code, TicketNumber number, Function<Ticket, QueueChange.Kind> change) {
        unitOfWork.inTransaction(() -> {
            var queue = queue(code);
            var ticket = tickets.lockByNumber(queue.id(), today(queue), number)
                    .orElseThrow(() ->
                            new DomainException(ErrorCode.TICKET_NOT_FOUND, "Ticket " + number + " not found today"));
            var kind = change.apply(ticket);
            tickets.update(ticket);
            publish(queue, kind, number, ticket.desk());
            return null;
        });
    }

    private void publish(Queue queue, QueueChange.Kind kind, TicketNumber number, String desk) {
        var sequence = queues.nextSequence(queue.id());
        publisher.publish(new QueueChange(
                UUID.randomUUID(),
                queue.id(),
                queue.organizationId(),
                sequence,
                clock.instant(),
                kind,
                number == null ? null : number.label(),
                desk));
    }

    private UUID organizationOf(Ticket ticket) {
        return queues.findOrganization(ticket.queueId());
    }

    private Queue queue(QueueCode code) {
        return queues.findByCode(code)
                .orElseThrow(() -> new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code"));
    }

    private LocalDate today(Queue queue) {
        return LocalDate.now(clock.withZone(queue.timeZone()));
    }

    private static String requireKey(String key) {
        if (key == null || key.length() < 8 || key.length() > 64) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Idempotency-Key header must have 8 to 64 characters");
        }
        return key;
    }
}
