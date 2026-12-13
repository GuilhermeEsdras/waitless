package tech.esdras.waitless.organizations.domain;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Set;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

/** Names, languages and time zones for organizations and locations, checked in one place. */
public final class OrganizationPolicy {

    public static final int NAME_MAX = 60;
    public static final Set<String> LANGUAGES = Set.of("en", "pt-BR");
    public static final String DEFAULT_LANGUAGE = "en";
    public static final ZoneId DEFAULT_ZONE = ZoneId.of("America/Sao_Paulo");

    private OrganizationPolicy() {}

    public static String name(String raw) {
        var name = raw == null ? "" : raw.strip().replaceAll("\\s+", " ");
        if (name.isEmpty() || name.length() > NAME_MAX) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Names must have 1 to " + NAME_MAX + " characters");
        }
        return name;
    }

    /** A missing language falls back to English; an unknown one is refused. */
    public static String language(String raw) {
        if (raw == null || raw.isBlank()) {
            return DEFAULT_LANGUAGE;
        }
        return LANGUAGES.stream()
                .filter(tag -> tag.equalsIgnoreCase(raw.strip()))
                .findFirst()
                .orElseThrow(
                        () -> new DomainException(ErrorCode.INVALID_INPUT, "Language must be one of " + LANGUAGES));
    }

    /** A region-based IANA zone, like the one a browser reports. A missing zone gets the default. */
    public static ZoneId timeZone(String raw) {
        if (raw == null || raw.isBlank()) {
            return DEFAULT_ZONE;
        }
        try {
            return ZoneId.of(raw.strip());
        } catch (DateTimeException e) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Unknown time zone " + raw);
        }
    }
}
