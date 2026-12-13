package tech.esdras.waitless;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/**
 * The whole application on real PostgreSQL and Kafka, on a random port. Every integration test uses this one
 * configuration, so Spring caches a single context and the containers start once per test run.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"spring.kafka.properties.schema.registry.url=mock://waitless-test", "waitless.demo.enabled=false"
        })
@Import(TestcontainersConfiguration.class)
public @interface IntegrationTest {}
