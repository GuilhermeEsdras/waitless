package tech.esdras.waitless.queueing.adapter.jdbc;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.queueing.application.DataRetention;

/** Periodically runs {@link DataRetention} to keep personal data minimal. */
@Component
class DataRetentionJob {

    private static final Logger log = LoggerFactory.getLogger(DataRetentionJob.class);

    private final DataRetention retention;

    DataRetentionJob(DataRetention retention) {
        this.retention = retention;
    }

    @Scheduled(
            fixedDelayString = "${waitless.retention.interval:PT1H}",
            initialDelayString = "${waitless.retention.initial-delay:PT5M}")
    void run() {
        var result = retention.run();
        if (result.namesScrubbed() > 0 || result.idempotencyKeysRemoved() > 0) {
            log.info(
                    "Data retention: scrubbed {} first names, removed {} idempotency keys",
                    result.namesScrubbed(),
                    result.idempotencyKeysRemoved());
        }
    }
}
