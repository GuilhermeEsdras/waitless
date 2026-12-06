package tech.esdras.waitless.queueing;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.organizations.Organizations;
import tech.esdras.waitless.queueing.application.IdempotencyStore;
import tech.esdras.waitless.queueing.application.QueueChangePublisher;
import tech.esdras.waitless.queueing.application.QueueCommands;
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
}
