package tech.esdras.waitless.audit;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

/** Lightweight per-IP sliding-window rate limiter to protect anonymous queue and ticket endpoints. */
@Component
public class RateLimiter {

    private static final Duration LONGEST_WINDOW = Duration.ofHours(1);

    private final WaitlessProperties properties;
    private final ClientAddress clientAddress;
    private final ConcurrentHashMap<String, Deque<Instant>> buckets = new ConcurrentHashMap<>();

    public RateLimiter(WaitlessProperties properties, ClientAddress clientAddress) {
        this.properties = properties;
        this.clientAddress = clientAddress;
    }

    public void checkQueueCreate(HttpServletRequest request) {
        var config = properties.rateLimit();
        if (config == null || !config.enabled() || config.queuesPerHour() <= 0) {
            return;
        }
        String ip = clientIp(request);
        if (!allow("queue-create:" + ip, config.queuesPerHour(), LONGEST_WINDOW, Instant.now())) {
            throw new DomainException(
                    ErrorCode.RATE_LIMITED, "Too many queues created from this address. Try again later.");
        }
    }

    /** Counts per address, and everyone on one Wi-Fi shares it, so the limit has to fit a whole waiting room. */
    public void checkTicketTake(HttpServletRequest request) {
        var config = properties.rateLimit();
        if (config == null || !config.enabled() || config.ticketsPerMinute() <= 0) {
            return;
        }
        String ip = clientIp(request);
        if (!allow("ticket-take:" + ip, config.ticketsPerMinute(), Duration.ofMinutes(1), Instant.now())) {
            throw new DomainException(
                    ErrorCode.RATE_LIMITED, "Too many tickets requested. Wait a moment and try again.");
        }
    }

    boolean allow(String key, int limit, Duration window, Instant now) {
        Instant cutoff = now.minus(window);
        var allowed = new AtomicBoolean();
        buckets.compute(key, (ignored, existing) -> {
            Deque<Instant> timestamps = existing == null ? new ArrayDeque<>() : existing;
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
                timestamps.removeFirst();
            }
            if (timestamps.size() < limit) {
                timestamps.addLast(now);
                allowed.set(true);
            }
            return timestamps;
        });
        return allowed.get();
    }

    /** Forgets addresses that went quiet, so memory follows the last hour and not every visitor ever seen. */
    @Scheduled(fixedDelay = 600_000, initialDelay = 600_000)
    void forgetQuietAddresses() {
        forgetQuietSince(Instant.now().minus(LONGEST_WINDOW));
    }

    void forgetQuietSince(Instant cutoff) {
        buckets.forEach((key, ignored) -> buckets.computeIfPresent(
                key,
                (same, timestamps) ->
                        timestamps.isEmpty() || timestamps.peekLast().isBefore(cutoff) ? null : timestamps));
    }

    int trackedAddresses() {
        return buckets.size();
    }

    private String clientIp(HttpServletRequest request) {
        String ip = clientAddress.of(request);
        return ip != null ? ip : "unknown";
    }
}
