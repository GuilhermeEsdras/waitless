package tech.esdras.waitless.identity.adapter.web;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.audit.AuditTrail;
import tech.esdras.waitless.identity.AccountPrincipal;
import tech.esdras.waitless.identity.Sessions;
import tech.esdras.waitless.identity.application.SignIn;
import tech.esdras.waitless.identity.domain.Account;

/**
 * Sign-in for business users. The web app first reads the session (which also hands it a CSRF
 * token), then sends that token in {@code X-XSRF-TOKEN} on every POST here.
 */
@RestController
@RequestMapping("/api/auth")
class AuthController {

    private final SignIn signIn;
    private final Sessions sessions;
    private final WaitlessProperties properties;
    private final AuditTrail audit;
    private final boolean google;

    AuthController(SignIn signIn, Sessions sessions, WaitlessProperties properties, AuditTrail audit) {
        this.signIn = signIn;
        this.sessions = sessions;
        this.properties = properties;
        this.audit = audit;
        this.google = properties.google().enabled();
    }

    record MagicLinkRequest(String email, @Nullable String locale) {}

    record VerifyRequest(String token) {}

    record AccountView(String id, String email, @Nullable String name, boolean admin) {}

    /** The current session: who is signed in (if anyone), the CSRF token, and the sign-in methods on offer. */
    record SessionView(@Nullable AccountView account, String csrfToken, boolean google) {}

    @GetMapping("/session")
    SessionView session(
            @Parameter(hidden = true) @Nullable Authentication authentication,
            @Parameter(hidden = true) CsrfToken csrf) {
        var account = authentication != null && authentication.getPrincipal() instanceof AccountPrincipal principal
                ? signIn.account(principal.accountId()).map(this::view).orElse(null)
                : null;
        return new SessionView(account, csrf.getToken(), google);
    }

    /** Emails a sign-in link. Always 202, whether or not the address has an account. */
    @PostMapping("/magic-link")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void requestLink(@RequestBody MagicLinkRequest request) {
        signIn.requestLink(request.email(), request.locale());
    }

    @PostMapping("/magic-link/verify")
    SessionView verify(
            @RequestBody VerifyRequest request,
            @Parameter(hidden = true) CsrfToken csrf,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        var account = signIn.verifyLink(request.token());
        sessions.signIn(account, httpRequest, httpResponse);
        audit.record(
                "ACCOUNT_SIGN_IN",
                account.email().value(),
                "magic-link",
                "ACCOUNT",
                account.id().toString(),
                account.email().value(),
                null,
                httpRequest);
        return new SessionView(view(account), csrf.getToken(), google);
    }

    @PostMapping("/sign-out")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signOut(
            @Parameter(hidden = true) @Nullable Authentication authentication,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        sessions.signOut(httpRequest, httpResponse, authentication);
    }

    private AccountView view(Account account) {
        return new AccountView(
                account.id().toString(),
                account.email().value(),
                account.name(),
                properties.isAdmin(account.email().value()));
    }
}
