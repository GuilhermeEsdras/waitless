package tech.esdras.waitless.queueing.domain;

import java.time.Instant;
import java.util.UUID;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

/** One ticket in one queue. Transitions are checked here, before any SQL runs. */
public final class Ticket {

    private final UUID id;
    private final UUID queueId;
    private final TicketNumber number;
    private TicketStatus status;
    private String desk;
    private Instant calledAt;
    private Instant closedAt;

    public Ticket(
            UUID id,
            UUID queueId,
            TicketNumber number,
            TicketStatus status,
            String desk,
            Instant calledAt,
            Instant closedAt) {
        this.id = id;
        this.queueId = queueId;
        this.number = number;
        this.status = status;
        this.desk = desk;
        this.calledAt = calledAt;
        this.closedAt = closedAt;
    }

    public QueueChange.Kind call(String desk, Instant now) {
        moveTo(TicketStatus.CALLED);
        this.desk = desk;
        this.calledAt = now;
        return QueueChange.Kind.TICKET_CALLED;
    }

    public QueueChange.Kind recall(Instant now) {
        if (status != TicketStatus.CALLED) {
            throw illegal(TicketStatus.CALLED);
        }
        this.calledAt = now;
        return QueueChange.Kind.TICKET_RECALLED;
    }

    public QueueChange.Kind serve(Instant now) {
        close(TicketStatus.SERVED, now);
        return QueueChange.Kind.TICKET_SERVED;
    }

    public QueueChange.Kind markNoShow(Instant now) {
        close(TicketStatus.NO_SHOW, now);
        return QueueChange.Kind.TICKET_NO_SHOW;
    }

    public QueueChange.Kind cancel(Instant now) {
        close(TicketStatus.CANCELLED, now);
        return QueueChange.Kind.TICKET_CANCELLED;
    }

    private void close(TicketStatus target, Instant now) {
        moveTo(target);
        this.closedAt = now;
    }

    private void moveTo(TicketStatus target) {
        if (!status.next().contains(target)) {
            throw illegal(target);
        }
        status = target;
    }

    private DomainException illegal(TicketStatus target) {
        return new DomainException(
                ErrorCode.ILLEGAL_TRANSITION, "Ticket " + number + " is " + status + " and cannot become " + target);
    }

    public UUID id() {
        return id;
    }

    public UUID queueId() {
        return queueId;
    }

    public TicketNumber number() {
        return number;
    }

    public TicketStatus status() {
        return status;
    }

    public String desk() {
        return desk;
    }

    public Instant calledAt() {
        return calledAt;
    }

    public Instant closedAt() {
        return closedAt;
    }
}
