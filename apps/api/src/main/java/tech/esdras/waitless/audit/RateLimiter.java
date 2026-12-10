package tech.esdras.waitless.audit;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;

/** Lightweight per-IP sliding-window rate limiter to protect anonymous queue and ticket endpoints. */
@Component
public class RateLimiter {

    private final WaitlessProperties properties;
    private final ConcurrentHashMap<String, Deque<Instant>> buckets = new ConcurrentHashMap<>();

    public RateLimiter(WaitlessProperties properties) {
        this.properties = properties;
    }

    public void checkQueueCreate(HttpServletRequest request) {
        var config = properties.rateLimit();
        if (config == null || !config.enabled() || config.queuesPerHour() <= 0) {
            return;
        }
        String ip = clientIp(request);
        if (!allow("queue-create:" + ip, config.queuesPerHour(), Duration.ofHours(1), Instant.now())) {
            throw new DomainException(ErrorCode.RATE_LIMITED, "Too many queues created from this address. Try again later.");
        }
    }

    public void checkTicketTake(HttpServletRequest request) {
        var config = properties.rateLimit();
        if (config == null || !config.enabled() || config.ticketsPerMinute() <= 0) {
            return;
        }
        String ip = clientIp(request);
        if (!allow("ticket-take:" + ip, config.ticketsPerMinute(), Duration.ofMinutes(1), Instant.now())) {
            throw new DomainException(ErrorCode.RATE_LIMITED, "Too many tickets requested. Wait a moment and try again.");
        }
    }

    boolean allow(String key, int limit, Duration window, Instant now) {
        Instant cutoff = now.minus(window);
        Deque<Instant> timestamps = buckets.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
                timestamps.removeFirst();
            }
            if (timestamps.size() >= limit) {
                return false;
            }
            timestamps.addLast(now);
            return true;
        }
    }

    private static String clientIp(HttpServletRequest request) {
        String ip = AuditTrail.firstIp(request.getHeader("X-Forwarded-For"), request.getRemoteAddr());
        return ip != null ? ip : "unknown";
    }
}
