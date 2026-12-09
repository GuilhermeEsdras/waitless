package tech.esdras.waitless.queueing.domain;

import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import java.security.SecureRandom;
import java.util.Locale;
import java.util.regex.Pattern;

/** The short public code printed on a queue's poster, like {@code BRB7K2}. */
public record QueueCode(String value) {

    // No 0/O, 1/I/L: the code is read aloud and typed from paper.
    private static final String ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final Pattern FORMAT = Pattern.compile("[A-Z2-9]{6}");
    private static final SecureRandom RANDOM = new SecureRandom();

    public QueueCode {
        if (value == null || !FORMAT.matcher(value).matches()) {
            throw new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code");
        }
    }

    public static QueueCode parse(String raw) {
        return new QueueCode(raw == null ? null : raw.strip().toUpperCase(Locale.ROOT));
    }

    public static QueueCode random() {
        var code = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return new QueueCode(code.toString());
    }

    @Override
    public String toString() {
        return value;
    }
}
