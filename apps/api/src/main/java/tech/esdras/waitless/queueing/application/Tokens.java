package tech.esdras.waitless.queueing.application;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Ticket links and staff keys are 128-bit secrets; only their SHA-256 hashes are stored. A ticket
 * token is derived from the request's idempotency key with an HMAC, so a retried request gets the
 * same link back without the server ever storing it.
 */
public final class Tokens {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Base64.Encoder URL = Base64.getUrlEncoder().withoutPadding();
    private final SecretKeySpec pepper;

    public Tokens(String pepper) {
        if (pepper == null || pepper.length() < 32) {
            throw new IllegalArgumentException("waitless.token-pepper must have at least 32 characters");
        }
        this.pepper = new SecretKeySpec(pepper.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    public String randomSecret() {
        var bytes = new byte[16];
        RANDOM.nextBytes(bytes);
        return URL.encodeToString(bytes);
    }

    public String ticketToken(UUID queueId, String idempotencyKey) {
        try {
            var mac = Mac.getInstance("HmacSHA256");
            mac.init(pepper);
            var digest = mac.doFinal(("ticket:" + queueId + ":" + idempotencyKey).getBytes(StandardCharsets.UTF_8));
            return URL.encodeToString(Arrays.copyOf(digest, 16));
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new IllegalStateException(e);
        }
    }

    public static byte[] hash(String secret) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
