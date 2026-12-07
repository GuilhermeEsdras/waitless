package tech.esdras.waitless.queueing.demo;

import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.queueing.application.QueueCommands;
import tech.esdras.waitless.queueing.application.QueueReads;
import tech.esdras.waitless.queueing.domain.DomainException;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.TicketNumber;

/**
 * Serves the public demo queue, so anyone can try Waitless with two devices. Its steady trickle of
 * events also keeps the free Kafka service from powering off when idle.
 */
@Component
class DemoQueueBot {

    private static final Logger log = LoggerFactory.getLogger(DemoQueueBot.class);
    private static final int KEEP_WAITING = 3;

    private final QueueCommands commands;
    private final QueueReads reads;
    private final WaitlessProperties.Demo demo;

    DemoQueueBot(QueueCommands commands, QueueReads reads, WaitlessProperties properties) {
        this.commands = commands;
        this.reads = reads;
        this.demo = properties.demo();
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
        if (!demo.enabled()) {
            return;
        }
        try {
            var code = QueueCode.parse(demo.code());
            var board = reads.board(code).orElseThrow();
            if (board.status() != QueueStatus.OPEN) {
                return;
            }
            board.nowServing().stream().findFirst()
                    .ifPresent(called -> commands.serve(code, TicketNumber.parse(called.number())));
            if (board.waiting().size() < KEEP_WAITING) {
                commands.takeTicket(code, UUID.randomUUID().toString(), null);
            }
            callNext(code);
        } catch (DomainException e) {
            log.debug("Demo bot skipped a step: {}", e.getMessage());
        }
    }

    private Optional<TicketNumber> callNext(QueueCode code) {
        return commands.callNext(code, UUID.randomUUID().toString(), "Desk 1");
    }
}
