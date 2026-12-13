package tech.esdras.waitless.admin;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.admin.AdminModels.VisitRequest;
import tech.esdras.waitless.audit.ClientAddress;

/** Collects lightweight, cookie-free page view beacons. */
@RestController
@RequestMapping("/api/analytics")
class AnalyticsController {

    private final AdminAnalyticsStore store;
    private final ClientAddress clientAddress;

    AnalyticsController(AdminAnalyticsStore store, ClientAddress clientAddress) {
        this.store = store;
        this.clientAddress = clientAddress;
    }

    @PostMapping("/visit")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void recordVisit(@RequestBody VisitRequest request, HttpServletRequest httpRequest) {
        var ua = httpRequest.getHeader("User-Agent");
        if (isBot(ua)) {
            return;
        }
        var fingerprint = clientAddress.of(httpRequest) + "|" + (ua != null ? ua : "");
        store.recordVisit(request.path(), request.locale(), fingerprint);
    }

    private static boolean isBot(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return false;
        var lower = userAgent.toLowerCase(Locale.ROOT);
        return lower.contains("bot")
                || lower.contains("crawler")
                || lower.contains("spider")
                || lower.contains("pingdom")
                || lower.contains("uptimerobot");
    }
}
