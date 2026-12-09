package tech.esdras.waitless;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.testcontainers.kafka.KafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tech.esdras.waitless.identity.CapturedMail;

/** Real PostgreSQL and Kafka for tests. No H2, no mocked SQL. */
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgres() {
        return new PostgreSQLContainer("postgres:18-alpine");
    }

    @Bean
    @ServiceConnection
    KafkaContainer kafka() {
        return new KafkaContainer("apache/kafka-native:4.1.1");
    }

    /** Sign-in emails stay in memory. Declared here, not with a mock, so every test shares one context. */
    @Bean
    @Primary
    CapturedMail capturedMail() {
        return new CapturedMail();
    }
}
