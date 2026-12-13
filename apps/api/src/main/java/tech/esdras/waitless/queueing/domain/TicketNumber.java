package tech.esdras.waitless.queueing.domain;

import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

/** A ticket's number as people see it: the queue's prefix plus at least three digits, like {@code A042}. */
public record TicketNumber(char prefix, int sequence) {

    public TicketNumber {
        if (prefix < 'A' || prefix > 'Z' || sequence < 1) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Invalid ticket number");
        }
    }

    public static TicketNumber parse(String label) {
        if (label == null || label.length() < 2 || !label.substring(1).chars().allMatch(Character::isDigit)) {
            throw new DomainException(ErrorCode.TICKET_NOT_FOUND, "Unknown ticket number");
        }
        return new TicketNumber(Character.toUpperCase(label.charAt(0)), Integer.parseInt(label.substring(1)));
    }

    public String label() {
        return prefix + String.format("%03d", sequence);
    }

    @Override
    public String toString() {
        return label();
    }
}
