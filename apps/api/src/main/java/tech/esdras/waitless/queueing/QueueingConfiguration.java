package tech.esdras.waitless.queueing;

import java.time.Clock;
import java.util.UUID;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.organizations.Organizations;
import tech.esdras.waitless.queueing.application.DataRetention;
import tech.esdras.waitless.queueing.application.DisplayStore;
import tech.esdras.waitless.queueing.application.Displays;
import tech.esdras.waitless.queueing.application.IdempotencyStore;
import tech.esdras.waitless.queueing.application.QueueAdmin;
import tech.esdras.waitless.queueing.application.QueueChangePublisher;
import tech.esdras.waitless.queueing.application.QueueCommands;
import tech.esdras.waitless.queueing.application.QueueReads;
import tech.esdras.waitless.queueing.application.QueueStore;
import tech.esdras.waitless.queueing.application.TicketStore;
import tech.esdras.waitless.queueing.application.Tokens;
import tech.esdras.waitless.queueing.application.UnitOfWork;
import tech.esdras.waitless.queueing.domain.QueueChange;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;

/** Wires the framework-free use cases to their Spring adapters. */
@Configuration(proxyBeanMethods = false)
class QueueingConfiguration {

    @Bean
    Tokens tokens(WaitlessProperties properties) {
        return new Tokens(properties.tokenPepper());
    }

    @Bean
    QueueCommands queueCommands(QueueStore queues, TicketStore tickets, IdempotencyStore idempotency, QueueChangePublisher publisher,
                                Organizations organizations, UnitOfWork unitOfWork, Tokens tokens, Clock clock) {
        return new QueueCommands(queues, tickets, idempotency, publisher, organizations, unitOfWork, tokens, clock);
    }

    @Bean
    QueueAdmin queueAdmin(QueueStore queues, QueueReads reads, QueueChangePublisher publisher, Organizations organizations,
                          UnitOfWork unitOfWork, Clock clock) {
        return new QueueAdmin(queues, reads, publisher, organizations, unitOfWork, clock);
    }

    @Bean
    Displays displays(DisplayStore displays, QueueStore queues, QueueCommands commands, UnitOfWork unitOfWork, Tokens tokens, Clock clock) {
        return new Displays(displays, queues, commands, unitOfWork, tokens, clock);
    }

    @Bean
    DataRetention dataRetention(TicketStore tickets, IdempotencyStore idempotency, Clock clock) {
        return new DataRetention(tickets, idempotency, clock);
    }

    @Bean
    QueueControl queueControl(QueueCommands commands, QueueStore queues, QueueChangePublisher publisher,
                              UnitOfWork unitOfWork, Clock clock) {
        return new QueueControl() {
            @Override
            public void changeStatus(String code, String status) {
                var target = switch (status) {
                    case "open" -> QueueStatus.OPEN;
                    case "pause" -> QueueStatus.PAUSED;
                    case "close" -> QueueStatus.CLOSED;
                    default -> throw new DomainException(ErrorCode.INVALID_INPUT, "Unknown queue status: " + status);
                };
                commands.changeStatus(QueueCode.parse(code), target);
            }

            @Override
            public void archive(String code) {
                var parsed = QueueCode.parse(code);
                var queue = queues.findByCode(parsed)
                        .orElseThrow(() -> new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code"));
                unitOfWork.inTransaction(() -> {
                    if (queue.status() != QueueStatus.CLOSED) {
                        queues.updateStatus(queue.id(), QueueStatus.CLOSED);
                        var seq = queues.nextSequence(queue.id());
                        publisher.publish(new QueueChange(UUID.randomUUID(), queue.id(), queue.organizationId(),
                                seq, clock.instant(), QueueChange.Kind.QUEUE_CLOSED, null, null));
                    }
                    queues.archive(queue.id());
                    return null;
                });
            }
        };
    }
}
