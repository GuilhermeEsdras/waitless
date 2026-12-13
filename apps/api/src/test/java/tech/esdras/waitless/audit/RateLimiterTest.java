package tech.esdras.waitless.audit;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.WaitlessProperties.Demo;
import tech.esdras.waitless.WaitlessProperties.Google;
import tech.esdras.waitless.WaitlessProperties.Mail;
import tech.esdras.waitless.WaitlessProperties.RateLimit;

class RateLimiterTest {

    @Test
    void forgetsAddressesThatWentQuietAndKeepsTheOnesStillInTheWindow() {
        var limiter = limiter();
        var window = Duration.ofHours(1);
        var t0 = Instant.parse("2026-12-09T12:00:00Z");
        limiter.allow("test:1.2.3.4", 1, window, t0);
        limiter.allow("test:9.9.9.9", 1, window, t0.plusSeconds(1800));

        limiter.forgetQuietSince(t0.plusSeconds(60));

        assertThat(limiter.trackedAddresses()).isEqualTo(1);
        assertThat(limiter.allow("test:9.9.9.9", 1, window, t0.plusSeconds(1860))).isFalse();
    }

    @Test
    void enforcesSlidingWindowLimitAndAllowsAgainAfterWindowPasses() {
        var limiter = limiter();
        var window = Duration.ofMinutes(1);
        var t0 = Instant.parse("2026-12-09T12:00:00Z");

        assertThat(limiter.allow("test:1.2.3.4", 2, window, t0)).isTrue();
        assertThat(limiter.allow("test:1.2.3.4", 2, window, t0.plusSeconds(10))).isTrue();
        assertThat(limiter.allow("test:1.2.3.4", 2, window, t0.plusSeconds(20))).isFalse();

        // Different key stays isolated.
        assertThat(limiter.allow("test:9.9.9.9", 2, window, t0.plusSeconds(20))).isTrue();

        // After the 1-minute window passes, capacity opens up again.
        assertThat(limiter.allow("test:1.2.3.4", 2, window, t0.plusSeconds(61))).isTrue();
    }

    private static RateLimiter limiter() {
        return new RateLimiter(new WaitlessProperties(
                List.of("http://localhost:3000"),
                "http://localhost:3000/waitless",
                "pepper",
                new Demo(false, "DEMO42", 40_000),
                new Mail("Waitless <no-reply@example.com>", null),
                new Google(null, null),
                null,
                null,
                new RateLimit(true, 2, 5)));
    }
}
