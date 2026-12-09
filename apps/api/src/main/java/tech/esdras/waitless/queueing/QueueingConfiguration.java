package tech.esdras.waitless.queueing;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tech.esdras.waitless.WaitlessProperties;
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
}
