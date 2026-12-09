package tech.esdras.waitless.identity.application;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.identity.domain.Account;
import tech.esdras.waitless.identity.domain.Email;

public interface AccountStore {

    /** Returns the account for this email, creating it on first sign-in. A name only fills a blank one. */
    Account upsert(Email email, @Nullable String name);

    Optional<Account> find(UUID id);

    List<Account> findAll(Collection<UUID> ids);
}
