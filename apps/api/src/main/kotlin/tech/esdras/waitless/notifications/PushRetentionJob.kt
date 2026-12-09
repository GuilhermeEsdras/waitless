package tech.esdras.waitless.notifications

import org.slf4j.LoggerFactory
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Component

/** Cleans up expired Web Push subscriptions older than 24 hours. */
@Component
class PushRetentionJob(private val service: NotificationService) {

    private val log = LoggerFactory.getLogger(javaClass)

    @Scheduled(fixedDelayString = "\${waitless.retention.interval:PT1H}", initialDelayString = "\${waitless.retention.initial-delay:PT5M}")
    fun run() {
        val removed = service.purgeStaleSubscriptions()
        if (removed > 0) {
            log.info("Push retention: removed {} stale subscriptions", removed)
        }
    }
}
