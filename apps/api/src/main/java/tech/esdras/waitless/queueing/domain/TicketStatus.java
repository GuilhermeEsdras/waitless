package tech.esdras.waitless.queueing.domain;

import java.util.EnumSet;
import java.util.Set;

/** The ticket state machine. Each state lists where it may go next. */
public enum TicketStatus {
    WAITING,
    CALLED,
    SERVED,
    NO_SHOW,
    CANCELLED;

    public Set<TicketStatus> next() {
        return switch (this) {
            case WAITING -> EnumSet.of(CALLED, CANCELLED);
            case CALLED -> EnumSet.of(CALLED, SERVED, NO_SHOW);
            case SERVED, NO_SHOW, CANCELLED -> EnumSet.noneOf(TicketStatus.class);
        };
    }

    public boolean isClosed() {
        return next().isEmpty();
    }
}
