package tech.esdras.waitless.notifications

import org.slf4j.LoggerFactory
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Component

/** Forgets Web Push subscriptions and applied events older than 24 hours. */
@Component
class PushRetentionJob(
    private val service: NotificationService,
) {
    private val log = LoggerFactory.getLogger(javaClass)

    @Scheduled(fixedDelayString = "\${waitless.retention.interval:PT1H}", initialDelayString = "\${waitless.retention.initial-delay:PT5M}")
    fun run() {
        service.forgetOldEvents()
        val removed = service.purgeStaleSubscriptions()
        if (removed > 0) {
            log.info("Push retention: removed {} stale subscriptions", removed)
        }
    }
}
