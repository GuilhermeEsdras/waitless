package tech.esdras.waitless.queueing;

import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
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
import tech.esdras.waitless.queueing.domain.Queue;
import tech.esdras.waitless.queueing.domain.QueueChange;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueuePolicy;
import tech.esdras.waitless.queueing.domain.QueueStatus;

/** Wires the framework-free use cases to their Spring adapters. */
@Configuration(proxyBeanMethods = false)
class QueueingConfiguration {

    @Bean
    Tokens tokens(WaitlessProperties properties) {
        return new Tokens(properties.tokenPepper());
    }

    @Bean
    QueueCommands queueCommands(
            QueueStore queues,
            TicketStore tickets,
            IdempotencyStore idempotency,
            QueueChangePublisher publisher,
            Organizations organizations,
            UnitOfWork unitOfWork,
            Tokens tokens,
            Clock clock) {
        return new QueueCommands(queues, tickets, idempotency, publisher, organizations, unitOfWork, tokens, clock);
    }

    @Bean
    QueueAdmin queueAdmin(
            QueueStore queues,
            QueueReads reads,
            QueueChangePublisher publisher,
            Organizations organizations,
            UnitOfWork unitOfWork,
            Clock clock) {
        return new QueueAdmin(queues, reads, publisher, organizations, unitOfWork, clock);
    }

    @Bean
    Displays displays(
            DisplayStore displays,
            QueueStore queues,
            QueueCommands commands,
            UnitOfWork unitOfWork,
            Tokens tokens,
            Clock clock) {
        return new Displays(displays, queues, commands, unitOfWork, tokens, clock);
    }

    @Bean
    DataRetention dataRetention(TicketStore tickets, IdempotencyStore idempotency, Clock clock) {
        return new DataRetention(tickets, idempotency, clock);
    }

    @Bean
    QueueControl queueControl(
            QueueCommands commands,
            QueueStore queues,
            QueueChangePublisher publisher,
            Organizations organizations,
            UnitOfWork unitOfWork,
            Clock clock) {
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
                        publisher.publish(new QueueChange(
                                UUID.randomUUID(),
                                queue.id(),
                                queue.organizationId(),
                                seq,
                                clock.instant(),
                                QueueChange.Kind.QUEUE_CLOSED,
                                null,
                                null));
                    }
                    queues.archive(queue.id());
                    return null;
                });
            }

            @Override
            public CreatedQueue createAtLocation(UUID locationId, String rawName, @Nullable String rawPrefix) {
                var name = QueuePolicy.name(rawName);
                var place = organizations
                        .location(locationId)
                        .orElseThrow(() -> new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found"));
                return unitOfWork.inTransaction(() -> {
                    var taken = queues.prefixesAt(locationId);
                    if (taken.size() >= QueueAdmin.MAX_QUEUES_PER_LOCATION) {
                        throw new DomainException(
                                ErrorCode.QUEUE_LIMIT_REACHED,
                                "A location can have at most " + QueueAdmin.MAX_QUEUES_PER_LOCATION + " queues");
                    }
                    var prefix = rawPrefix == null || rawPrefix.isBlank()
                            ? QueuePolicy.nextPrefix(taken)
                            : QueuePolicy.prefix(rawPrefix);
                    var queue = new Queue(
                            UUID.randomUUID(),
                            place.organizationId(),
                            locationId,
                            name,
                            prefix,
                            QueueCode.random(),
                            QueueStatus.OPEN,
                            0,
                            place.timeZone());
                    queues.insert(queue, null);
                    var seq = queues.nextSequence(queue.id());
                    publisher.publish(new QueueChange(
                            UUID.randomUUID(),
                            queue.id(),
                            queue.organizationId(),
                            seq,
                            clock.instant(),
                            QueueChange.Kind.QUEUE_OPENED,
                            null,
                            null));
                    return new CreatedQueue(queue.code().value(), queue.name(), String.valueOf(queue.prefix()));
                });
            }

            @Override
            public void update(String code, @Nullable String rawName, @Nullable List<String> rawDesks) {
                var name = rawName == null ? null : QueuePolicy.name(rawName);
                var desks = rawDesks == null ? null : QueuePolicy.desks(rawDesks);
                var queue = queues.findByCode(QueueCode.parse(code))
                        .orElseThrow(() -> new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code"));
                unitOfWork.inTransaction(() -> {
                    if (name != null) {
                        queues.rename(queue.id(), name);
                    }
                    if (desks != null) {
                        queues.replaceDesks(queue.id(), desks);
                    }
                    return null;
                });
            }
        };
    }
}
