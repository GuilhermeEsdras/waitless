package tech.esdras.waitless.queueing.demo;

import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.audit.AuditTrail;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.queueing.DemoControl;
import tech.esdras.waitless.queueing.application.QueueCommands;
import tech.esdras.waitless.queueing.application.QueueReads;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.TicketNumber;

/**
 * Serves the public demo queue, so anyone can try Waitless with two devices. Its steady trickle of
 * events also keeps the free Kafka service from powering off when idle. Resets automatically at
 * night and whenever ticket history reaches the threshold, and exposes manual superadmin control.
 */
@Component
class DemoQueueBot implements DemoControl {

    private static final Logger log = LoggerFactory.getLogger(DemoQueueBot.class);
    private static final int KEEP_WAITING = 3;
    private static final int AUTO_RESET_THRESHOLD = 500;

    private final QueueCommands commands;
    private final QueueReads reads;
    private final WaitlessProperties.Demo demo;
    private final JdbcClient jdbc;
    private final TransactionTemplate tx;
    private final AuditTrail audit;
    private final AtomicBoolean botRunning;

    DemoQueueBot(
            QueueCommands commands,
            QueueReads reads,
            WaitlessProperties properties,
            JdbcClient jdbc,
            PlatformTransactionManager transactionManager,
            AuditTrail audit) {
        this.commands = commands;
        this.reads = reads;
        this.demo = properties.demo();
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(transactionManager);
        this.audit = audit;
        this.botRunning = new AtomicBoolean(properties.demo().enabled());
    }

    @EventListener(ApplicationReadyEvent.class)
    void ensureQueue() {
        if (!demo.enabled()) {
            return;
        }
        var code = QueueCode.parse(demo.code());
        if (reads.board(code).isEmpty()) {
            commands.createQueue("Demo line", "D", code);
            log.info("Created the demo queue {}", code);
        }
    }

    @Scheduled(initialDelayString = "${waitless.demo.tick-millis}", fixedDelayString = "${waitless.demo.tick-millis}")
    void tick() {
        if (!demo.enabled() || !botRunning.get()) {
            return;
        }
        try {
            var code = QueueCode.parse(demo.code());
            var board = reads.board(code).orElse(null);
            if (board == null) {
                return;
            }
            if (totalTicketCount(code.value()) >= AUTO_RESET_THRESHOLD) {
                resetInternal("auto-threshold");
                return;
            }
            if (board.status() != QueueStatus.OPEN) {
                return;
            }
            board.nowServing().stream()
                    .findFirst()
                    .ifPresent(called -> commands.serve(code, TicketNumber.parse(called.number())));
            if (board.waiting().size() < KEEP_WAITING) {
                commands.takeTicket(code, UUID.randomUUID().toString(), null);
            }
            callNext(code);
        } catch (DomainException e) {
            log.debug("Demo bot skipped a step: {}", e.getMessage());
        }
    }

    @Scheduled(cron = "0 0 4 * * *", zone = "America/Sao_Paulo")
    void nightlyReset() {
        if (!demo.enabled()) {
            return;
        }
        resetInternal("nightly-schedule");
    }

    @Override
    public DemoStatus status() {
        var code = QueueCode.parse(demo.code());
        var board = reads.board(code);
        return new DemoStatus(
                demo.enabled(),
                botRunning.get(),
                code.value(),
                board.map(b -> b.status().name()).orElse("MISSING"),
                board.map(b -> (long) b.waiting().size()).orElse(0L),
                totalTicketCount(code.value()),
                AUTO_RESET_THRESHOLD);
    }

    @Override
    public synchronized DemoStatus pause() {
        botRunning.set(false);
        var code = QueueCode.parse(demo.code());
        if (reads.board(code).isPresent()) {
            commands.changeStatus(code, QueueStatus.PAUSED);
        }
        return status();
    }

    @Override
    public synchronized DemoStatus resume() {
        botRunning.set(true);
        var code = QueueCode.parse(demo.code());
        if (reads.board(code).isEmpty()) {
            commands.createQueue("Demo line", "D", code);
        } else {
            commands.changeStatus(code, QueueStatus.OPEN);
        }
        return status();
    }

    @Override
    public synchronized DemoStatus reset() {
        return resetInternal("superadmin");
    }

    private synchronized DemoStatus resetInternal(String reason) {
        var code = QueueCode.parse(demo.code());
        if (reads.board(code).isEmpty()) {
            commands.createQueue("Demo line", "D", code);
        }
        UUID queueId = jdbc.sql("select id from core.queue where public_code = :code and archived_at is null")
                .param("code", code.value())
                .query(UUID.class)
                .optional()
                .orElse(null);

        if (queueId != null) {
            tx.executeWithoutResult(ignored -> {
                jdbc.sql("delete from notifications.push_subscription where queue_id = :id")
                        .param("id", queueId)
                        .update();
                jdbc.sql("delete from core.ticket where queue_id = :id")
                        .param("id", queueId)
                        .update();
                jdbc.sql("delete from core.service_day_counter where queue_id = :id")
                        .param("id", queueId)
                        .update();
                jdbc.sql("delete from core.idempotency_key where scope like :scope")
                        .param("scope", "%:" + queueId)
                        .update();
            });
            commands.changeStatus(code, QueueStatus.OPEN);
            for (int i = 0; i < KEEP_WAITING; i++) {
                commands.takeTicket(code, UUID.randomUUID().toString(), null);
            }
            audit.recordSystem(
                    "DEMO_RESET",
                    reason,
                    "QUEUE",
                    code.value(),
                    "Demo line",
                    "Reset demo tickets and seeded fresh D001-D003");
            log.info("Reset demo queue {} ({})", code.value(), reason);
        }
        return status();
    }

    private long totalTicketCount(String code) {
        return jdbc.sql("""
                select count(*)
                from core.ticket t
                join core.queue q on q.id = t.queue_id
                where q.public_code = :code
                """).param("code", code).query(Long.class).single();
    }

    private Optional<TicketNumber> callNext(QueueCode code) {
        return commands.callNext(code, UUID.randomUUID().toString(), "Desk 1");
    }
}
