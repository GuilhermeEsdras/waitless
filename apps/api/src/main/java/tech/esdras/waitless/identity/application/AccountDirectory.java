package tech.esdras.waitless.identity.application;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import tech.esdras.waitless.identity.Accounts;
import tech.esdras.waitless.identity.domain.Account;
import tech.esdras.waitless.identity.domain.Email;

/** Accounts as other modules see them: an id, an email and maybe a name. */
public final class AccountDirectory implements Accounts {

    private final AccountStore store;

    public AccountDirectory(AccountStore store) {
        this.store = store;
    }

    @Override
    public AccountRef ensure(String email) {
        return ref(store.upsert(Email.parse(email), null));
    }

    @Override
    public List<AccountRef> find(Collection<UUID> ids) {
        return store.findAll(ids).stream().map(AccountDirectory::ref).toList();
    }

    @Override
    public String normalizeEmail(String email) {
        return Email.parse(email).value();
    }

    private static AccountRef ref(Account account) {
        return new AccountRef(account.id(), account.email().value(), account.name());
    }
}
