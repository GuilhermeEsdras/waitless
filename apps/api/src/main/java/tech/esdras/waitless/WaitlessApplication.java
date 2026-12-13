package tech.esdras.waitless;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableAsync
@EnableScheduling
public class WaitlessApplication {

    static {
        // Avro only (de)serializes classes from trusted packages: our generated event contracts.
        System.setProperty(
                "org.apache.avro.SERIALIZABLE_PACKAGES",
                "java.lang,java.util,java.math,java.time,tech.esdras.waitless.contracts.events");
    }

    public static void main(String[] args) {
        SpringApplication.run(WaitlessApplication.class, args);
    }
}
