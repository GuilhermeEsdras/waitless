package tech.esdras.waitless.audit;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;
import org.jspecify.annotations.Nullable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.WaitlessProperties;

/**
 * Records platform creation, sign-in, demo reset, and superadmin governance events with masked
 * network metadata so abuse investigation works without storing raw IPs.
 */
@Component
public class AuditTrail {

    private static final Logger log = LoggerFactory.getLogger(AuditTrail.class);
    private final JdbcClient jdbc;
    private final String pepper;

    AuditTrail(JdbcClient jdbc, WaitlessProperties properties) {
        this.jdbc = jdbc;
        this.pepper = properties.tokenPepper();
    }

    public void record(
            String eventType,
            @Nullable String actorEmail,
            String source,
            @Nullable String targetType,
            @Nullable String targetId,
            @Nullable String targetLabel,
            @Nullable String details,
            @Nullable HttpServletRequest request) {
        try {
            String rawIp = request == null ? null : firstIp(request.getHeader("X-Forwarded-For"), request.getRemoteAddr());
            String ipMasked = maskIp(rawIp);
            byte[] ipHash = rawIp == null || rawIp.isBlank() ? null : sha256(pepper + "|" + rawIp);
            String userAgent = request == null ? null : summarizeUserAgent(request.getHeader("User-Agent"));
            String origin = request == null ? null : extractOrigin(request.getHeader("Origin"), request.getHeader("Referer"));

            jdbc.sql("""
                    insert into analytics.audit_log
                        (event_type, actor_email, source, ip_masked, ip_hash, user_agent, origin, target_type, target_id, target_label, details)
                    values
                        (:eventType, :actorEmail, :source, :ipMasked, :ipHash, :userAgent, :origin, :targetType, :targetId, :targetLabel, :details)
                    """)
                    .param("eventType", eventType)
                    .param("actorEmail", clamp(actorEmail, 160))
                    .param("source", clamp(source, 80))
                    .param("ipMasked", ipMasked)
                    .param("ipHash", ipHash)
                    .param("userAgent", clamp(userAgent, 120))
                    .param("origin", clamp(origin, 120))
                    .param("targetType", clamp(targetType, 40))
                    .param("targetId", clamp(targetId, 120))
                    .param("targetLabel", clamp(targetLabel, 120))
                    .param("details", clamp(details, 300))
                    .update();
        } catch (Exception e) {
            log.warn("Could not record audit event {}: {}", eventType, e.getMessage());
        }
    }

    public void recordSystem(
            String eventType,
            String source,
            @Nullable String targetType,
            @Nullable String targetId,
            @Nullable String targetLabel,
            @Nullable String details) {
        record(eventType, "system", source, targetType, targetId, targetLabel, details, null);
    }

    @Scheduled(cron = "0 45 3 * * *")
    void purgeOld() {
        int removed = jdbc.sql("delete from analytics.audit_log where created_at < now() - interval '180 days'").update();
        if (removed > 0) {
            log.info("Audit retention: removed {} events older than 180 days", removed);
        }
    }

    static @Nullable String firstIp(@Nullable String forwardedFor, @Nullable String remoteAddr) {
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            int comma = forwardedFor.indexOf(',');
            return (comma >= 0 ? forwardedFor.substring(0, comma) : forwardedFor).trim();
        }
        return remoteAddr != null && !remoteAddr.isBlank() ? remoteAddr.trim() : null;
    }

    static @Nullable String maskIp(@Nullable String ip) {
        if (ip == null || ip.isBlank()) return null;
        if (ip.contains(".")) {
            int lastDot = ip.lastIndexOf('.');
            return lastDot > 0 ? ip.substring(0, lastDot) + ".x" : ip;
        }
        if (ip.contains(":")) {
            String[] parts = ip.split(":");
            if (parts.length > 4) {
                return parts[0] + ":" + parts[1] + ":" + parts[2] + ":" + parts[3] + ":xxxx";
            }
            return parts[0] + "::xxxx";
        }
        return ip;
    }

    static @Nullable String summarizeUserAgent(@Nullable String ua) {
        if (ua == null || ua.isBlank()) return null;
        String lower = ua.toLowerCase(Locale.ROOT);
        if (lower.contains("curl")) return "curl";
        if (lower.contains("playwright")) return "Playwright";
        if (lower.contains("bot") || lower.contains("crawler") || lower.contains("spider")) return "Bot";

        String browser = "Browser";
        if (lower.contains("edg/")) browser = "Edge";
        else if (lower.contains("chrome/") && !lower.contains("edg/")) browser = "Chrome";
        else if (lower.contains("firefox/")) browser = "Firefox";
        else if (lower.contains("safari/") && !lower.contains("chrome/")) browser = "Safari";

        String os = "Unknown OS";
        if (lower.contains("iphone") || lower.contains("ipad")) os = "iOS";
        else if (lower.contains("android")) os = "Android";
        else if (lower.contains("mac os x") || lower.contains("macintosh")) os = "macOS";
        else if (lower.contains("windows")) os = "Windows";
        else if (lower.contains("linux")) os = "Linux";

        return browser + " (" + os + ")";
    }

    private static @Nullable String extractOrigin(@Nullable String origin, @Nullable String referer) {
        String candidate = origin != null && !origin.isBlank() ? origin : referer;
        if (candidate == null || candidate.isBlank()) return null;
        try {
            URI uri = URI.create(candidate.trim());
            if (uri.getHost() != null) {
                return uri.getPath() != null && !uri.getPath().isBlank() && !uri.getPath().equals("/")
                        ? uri.getHost() + clamp(uri.getPath(), 60)
                        : uri.getHost();
            }
        } catch (Exception ignored) {
            // Fall back to truncated string.
        }
        return clamp(candidate, 100);
    }

    private static @Nullable String clamp(@Nullable String value, int max) {
        if (value == null || value.isBlank()) return null;
        String clean = value.trim();
        return clean.length() > max ? clean.substring(0, max) : clean;
    }

    private static byte[] sha256(String input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
