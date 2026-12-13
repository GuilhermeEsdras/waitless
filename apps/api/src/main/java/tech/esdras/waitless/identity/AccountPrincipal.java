package tech.esdras.waitless.identity;

import java.io.Serializable;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.AuthenticatedPrincipal;
import tech.esdras.waitless.identity.domain.Account;

/**
 * Who is signed in, kept in the server-side session. Other modules read it with
 * {@code @AuthenticationPrincipal AccountPrincipal}. Its name is the account id, never the email.
 */
public record AccountPrincipal(
        UUID accountId, String email, @Nullable String name) implements AuthenticatedPrincipal, Serializable {

    public static AccountPrincipal of(Account account) {
        return new AccountPrincipal(account.id(), account.email().value(), account.name());
    }

    @Override
    public String getName() {
        return accountId.toString();
    }
}
