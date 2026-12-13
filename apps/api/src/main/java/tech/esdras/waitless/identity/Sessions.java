package tech.esdras.waitless.identity;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.UUID;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.identity.application.AccountStore;
import tech.esdras.waitless.identity.domain.Account;

/**
 * Starts and ends server-side sessions. Both sign-in methods end here with the same principal, and
 * so does accepting a staff invite, which proves the email address just as a sign-in link does.
 */
@Component
public class Sessions {

    private final SecurityContextHolderStrategy holder = SecurityContextHolder.getContextHolderStrategy();
    private final SecurityContextRepository repository = new HttpSessionSecurityContextRepository();
    private final AccountStore accounts;

    Sessions(AccountStore accounts) {
        this.accounts = accounts;
    }

    public SecurityContextRepository repository() {
        return repository;
    }

    public void signIn(Account account, HttpServletRequest request, HttpServletResponse response) {
        // A new session id on every sign-in, so a session id planted before it is worthless after.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        var principal = AccountPrincipal.of(account);
        var authentication = UsernamePasswordAuthenticationToken.authenticated(
                principal, null, AuthorityUtils.createAuthorityList("ROLE_ACCOUNT"));
        var context = holder.createEmptyContext();
        context.setAuthentication(authentication);
        holder.setContext(context);
        repository.saveContext(context, request, response);
    }

    /** Signs in an account by id, for other modules that have proven who it is. */
    public void signIn(UUID accountId, HttpServletRequest request, HttpServletResponse response) {
        var account = accounts.find(accountId).orElseThrow();
        signIn(account, request, response);
    }

    public void signOut(HttpServletRequest request, HttpServletResponse response, Authentication authentication) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
    }
}
