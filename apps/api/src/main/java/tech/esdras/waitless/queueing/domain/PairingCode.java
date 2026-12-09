package tech.esdras.waitless.queueing.domain;

import java.security.SecureRandom;
import java.util.Locale;
import java.util.regex.Pattern;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

/** The six characters a TV shows while it waits to be paired, typed by staff in the console. */
public record PairingCode(String value) {

    // The same alphabet as queue codes: no 0/O, 1/I/L, because it is read off a screen across a room.
    private static final String ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final Pattern FORMAT = Pattern.compile("[A-Z2-9]{6}");
    private static final SecureRandom RANDOM = new SecureRandom();

    public PairingCode {
        if (value == null || !FORMAT.matcher(value).matches()) {
            throw new DomainException(ErrorCode.PAIRING_CODE_INVALID, "That is not a pairing code");
        }
    }

    /** Accepts what people type: lower case, spaces and dashes included. */
    public static PairingCode parse(String raw) {
        return new PairingCode(raw == null ? null : raw.replaceAll("[\\s-]", "").toUpperCase(Locale.ROOT));
    }

    public static PairingCode random() {
        var code = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return new PairingCode(code.toString());
    }

    @Override
    public String toString() {
        return value;
    }
}
