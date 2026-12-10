package tech.esdras.waitless.identity.application;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.identity.application.SignInMailer.Language;
import tech.esdras.waitless.identity.domain.Account;
import tech.esdras.waitless.identity.domain.Email;

/**
 * Sign-in for business users. There are no passwords: either a link sent by email (a 256-bit
 * secret, stored only as its SHA-256 hash, usable once for 15 minutes) or a verified Google
 * account. Both end in the same account, keyed by email, created on first sign-in.
 */
public final class SignIn {

    public static final Duration LINK_LIFETIME = Duration.ofMinutes(15);
    /** Links still usable at once for one email; more requests are ignored until one expires. */
    public static final int MAX_LIVE_LINKS = 3;

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Base64.Encoder URL = Base64.getUrlEncoder().withoutPadding();

    private final AccountStore accounts;
    private final SignInTokenStore tokens;
    private final SignInMailer mailer;
    private final String webUrl;
    private final Clock clock;

    public SignIn(AccountStore accounts, SignInTokenStore tokens, SignInMailer mailer, String webUrl, Clock clock) {
        this.accounts = accounts;
        this.tokens = tokens;
        this.mailer = mailer;
        this.webUrl = webUrl.endsWith("/") ? webUrl.substring(0, webUrl.length() - 1) : webUrl;
        this.clock = clock;
    }

    /**
     * Emails a sign-in link. The answer is the same whether or not an account exists, so nobody
     * can learn who uses Waitless by asking.
     */
    public void requestLink(String rawEmail, @Nullable String languageTag) {
        var email = Email.parse(rawEmail);
        var now = clock.instant();
        if (tokens.liveCount(email, now) >= MAX_LIVE_LINKS) {
            return;
        }
        var secret = randomSecret();
        tokens.save(hash(secret), email, now.plus(LINK_LIFETIME));
        // The secret travels in the URL fragment, which browsers never send to the web server.
        mailer.sendSignInLink(email, webUrl + "/signin/verify#token=" + secret, Language.of(languageTag));
    }

    /** Uses a link once and returns its account, created if this is the first sign-in. */
    public Account verifyLink(String secret) {
        if (secret == null || secret.isBlank() || secret.length() > 100) {
            throw invalidLink();
        }
        var email = tokens.consume(hash(secret), clock.instant()).orElseThrow(SignIn::invalidLink);
        tokens.deleteAll(email);
        var account = accounts.upsert(email, null);
        if (account.suspended()) {
            throw new DomainException(ErrorCode.ACCOUNT_SUSPENDED, "This account has been suspended");
        }
        return account;
    }

    /** Signs in with an identity Google has verified. Unverified addresses are refused. */
    public Account withGoogle(String rawEmail, boolean emailVerified, @Nullable String name) {
        if (!emailVerified) {
            throw new DomainException(ErrorCode.NOT_SIGNED_IN, "Google has not verified this email address");
        }
        var account = accounts.upsert(Email.parse(rawEmail), name == null || name.isBlank() ? null : name.strip());
        if (account.suspended()) {
            throw new DomainException(ErrorCode.ACCOUNT_SUSPENDED, "This account has been suspended");
        }
        return account;
    }

    /** The account behind a session, if it still exists and is active. */
    public Optional<Account> account(UUID id) {
        return accounts.find(id).filter(account -> !account.suspended());
    }

    private static String randomSecret() {
        var bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return URL.encodeToString(bytes);
    }

    static byte[] hash(String secret) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static DomainException invalidLink() {
        return new DomainException(ErrorCode.SIGN_IN_LINK_INVALID, "This sign-in link is invalid, used or expired");
    }
}
