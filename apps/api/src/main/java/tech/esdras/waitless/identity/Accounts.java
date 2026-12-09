package tech.esdras.waitless.identity;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The identity module's public API for other modules: who an account is, by id or by email. */
public interface Accounts {

    /** The account for this email, created if it does not exist yet. The email is checked and normalized. */
    AccountRef ensure(String email);

    List<AccountRef> find(Collection<UUID> ids);

    /** Checks and normalizes an email the way accounts store it (trimmed, lowercase). */
    String normalizeEmail(String email);

    record AccountRef(UUID id, String email, @Nullable String name) {}
}
