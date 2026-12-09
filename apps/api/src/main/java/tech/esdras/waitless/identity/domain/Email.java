package tech.esdras.waitless.identity.domain;

import java.util.Locale;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

/** An email address, trimmed and lowercased, so one person is one account whatever they type. */
public record Email(String value) {

    private static final int MAX_LENGTH = 254;

    public Email {
        if (value == null) {
            throw invalid();
        }
        value = value.strip().toLowerCase(Locale.ROOT);
        int at = value.indexOf('@');
        boolean valid = value.length() <= MAX_LENGTH
                && at > 0
                && at == value.lastIndexOf('@')
                && value.indexOf('.', at) > at + 1
                && !value.endsWith(".")
                && value.chars().noneMatch(Character::isWhitespace);
        if (!valid) {
            throw invalid();
        }
    }

    public static Email parse(String raw) {
        return new Email(raw);
    }

    private static DomainException invalid() {
        return new DomainException(ErrorCode.INVALID_INPUT, "Not a valid email address");
    }

    @Override
    public String toString() {
        return value;
    }
}
