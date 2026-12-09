package tech.esdras.waitless.queueing.domain;

import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import java.util.Collection;
import java.util.regex.Pattern;

/** Queue rules and limits, written once. API validation and the web forms follow these values. */
public final class QueuePolicy {

    public static final int NAME_MAX = 60;
    public static final int FIRST_NAME_MAX = 30;
    public static final int DESK_MAX = 20;
    public static final int MAX_WAITING = 500;
    private static final Pattern PREFIX = Pattern.compile("[A-Z]");

    private QueuePolicy() {}

    public static String name(String raw) {
        var name = raw == null ? "" : raw.strip();
        if (name.isEmpty() || name.length() > NAME_MAX) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Queue name must have 1 to " + NAME_MAX + " characters");
        }
        return name;
    }

    public static char prefix(String raw) {
        var prefix = raw == null || raw.isBlank() ? "A" : raw.strip().toUpperCase();
        if (!PREFIX.matcher(prefix).matches()) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Prefix must be one letter from A to Z");
        }
        return prefix.charAt(0);
    }

    /** The first letter from A to Z that no other queue at the location uses, so two lines never share numbers. */
    public static char nextPrefix(Collection<Character> taken) {
        for (char letter = 'A'; letter <= 'Z'; letter++) {
            if (!taken.contains(letter)) {
                return letter;
            }
        }
        return 'A';
    }

    /** Optional first name: blank becomes null, anything longer than the limit is refused. */
    public static String firstName(String raw) {
        return optional(raw, FIRST_NAME_MAX, "First name");
    }

    public static String desk(String raw) {
        return optional(raw, DESK_MAX, "Desk");
    }

    private static String optional(String raw, int max, String label) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        var value = raw.strip();
        if (value.length() > max) {
            throw new DomainException(ErrorCode.INVALID_INPUT, label + " must have at most " + max + " characters");
        }
        return value;
    }
}
