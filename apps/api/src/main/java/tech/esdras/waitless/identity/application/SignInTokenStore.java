package tech.esdras.waitless.identity.application;

import java.time.Instant;
import java.util.Optional;
import tech.esdras.waitless.identity.domain.Email;

/** Sign-in links by the SHA-256 hash of their secret. The secret itself is never stored. */
public interface SignInTokenStore {

    /** Drops expired links for this email and counts the ones still usable. */
    int liveCount(Email email, Instant now);

    void save(byte[] tokenHash, Email email, Instant expiresAt);

    /** Deletes the link and returns its email, if it existed and had not expired. Works once. */
    Optional<Email> consume(byte[] tokenHash, Instant now);

    void deleteAll(Email email);
}
