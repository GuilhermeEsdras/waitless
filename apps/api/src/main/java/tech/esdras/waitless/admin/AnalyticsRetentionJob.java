package tech.esdras.waitless.admin;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Keeps {@code analytics.page_visit} bounded by deleting visits older than 90 days. */
@Component
class AnalyticsRetentionJob {

    private static final Logger log = LoggerFactory.getLogger(AnalyticsRetentionJob.class);
    private final AdminAnalyticsStore store;

    AnalyticsRetentionJob(AdminAnalyticsStore store) {
        this.store = store;
    }

    @Scheduled(cron = "0 30 3 * * *")
    void run() {
        int removed = store.purgeVisitsOlderThan(90);
        if (removed > 0) {
            log.info("Analytics retention: removed {} page visits older than 90 days", removed);
        }
    }
}
