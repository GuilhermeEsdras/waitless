package tech.esdras.waitless.identity.adapter.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.identity.AccountPrincipal;
import tech.esdras.waitless.identity.domain.Account;

/** Starts and ends server-side sessions. Both sign-in methods end here with the same principal. */
@Component
class Sessions {

    private final SecurityContextHolderStrategy holder = SecurityContextHolder.getContextHolderStrategy();
    private final SecurityContextRepository repository = new HttpSessionSecurityContextRepository();

    SecurityContextRepository repository() {
        return repository;
    }

    void signIn(Account account, HttpServletRequest request, HttpServletResponse response) {
        // A new session id on every sign-in, so a session id planted before it is worthless after.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        var principal = AccountPrincipal.of(account);
        var authentication = UsernamePasswordAuthenticationToken.authenticated(principal, null, AuthorityUtils.createAuthorityList("ROLE_ACCOUNT"));
        var context = holder.createEmptyContext();
        context.setAuthentication(authentication);
        holder.setContext(context);
        repository.saveContext(context, request, response);
    }

    void signOut(HttpServletRequest request, HttpServletResponse response, Authentication authentication) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
    }
}
