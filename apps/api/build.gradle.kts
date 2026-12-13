plugins {
    id("waitless.spring-app")
    id("waitless.avro")
}

// Local tracing only. The agent stays out of the jar: production has 512 MB and runs without it.
val tracingAgent = configurations.create("tracingAgent") { isTransitive = false }

dependencies {
    tracingAgent(libs.opentelemetry.javaagent)

    implementation(platform(libs.spring.boot.bom))
    implementation(platform(libs.spring.modulith.bom))
    testImplementation(platform(libs.spring.boot.bom))

    implementation(libs.spring.boot.starter.webmvc)
    implementation(libs.spring.boot.starter.actuator)
    implementation(libs.spring.boot.starter.validation)
    implementation(libs.spring.boot.starter.security)
    implementation(libs.spring.boot.starter.security.oauth2.client)
    implementation(libs.spring.boot.starter.session.jdbc)
    implementation(libs.spring.boot.starter.mail)
    implementation(libs.springdoc.openapi)
    implementation(libs.spring.boot.starter.jdbc)
    implementation(libs.spring.boot.starter.flyway)
    implementation(libs.flyway.postgresql)
    implementation(libs.spring.boot.starter.kafka)
    implementation(libs.kafka.streams)
    implementation(libs.spring.modulith.starter.core)
    implementation(libs.spring.modulith.starter.jdbc)
    implementation(libs.avro)
    implementation(libs.kafka.avro.serializer) {
        // Keep Apache kafka-clients from Spring Boot instead of Confluent's -ccs build.
        exclude(group = "org.apache.kafka")
    }
    implementation(libs.kafka.streams.avro.serde) {
        exclude(group = "org.apache.kafka")
    }
    implementation(libs.jackson.module.kotlin)
    implementation(libs.kotlin.reflect)
    runtimeOnly(libs.postgresql)

    testImplementation(libs.spring.boot.starter.test)
    testImplementation(libs.spring.boot.starter.webmvc.test)
    testImplementation(libs.spring.boot.starter.security.test)
    testImplementation(libs.spring.boot.testcontainers)
    testImplementation(libs.spring.modulith.starter.test)
    testImplementation(libs.testcontainers.postgresql)
    testImplementation(libs.testcontainers.kafka)
    testImplementation(libs.testcontainers.junit)
    testImplementation(libs.kafka.streams.test.utils)
    testImplementation(libs.archunit)
}

springBoot {
    mainClass = "tech.esdras.waitless.WaitlessApplication"
}

// UI copy has one home, the web app's message files; the sign-in email reads its words from there.
tasks.processResources {
    from("../web/messages") { into("messages") }
}

tasks.test {
    // -Popenapi.update rewrites contracts/openapi from the code instead of checking it.
    systemProperty("openapi.update", providers.gradleProperty("openapi.update").isPresent)
}

// -Ptracing sends traces, metrics and logs of a local run to the Grafana container in infra/compose.yaml.
if (providers.gradleProperty("tracing").isPresent) {
    tasks.bootRun {
        val agent = tracingAgent.elements.map { it.single().asFile.absolutePath }
        jvmArgumentProviders.add(CommandLineArgumentProvider { listOf("-javaagent:${agent.get()}") })
        environment("OTEL_SERVICE_NAME", "waitless-api")
        environment("OTEL_EXPORTER_OTLP_ENDPOINT", "http://localhost:4318")
    }
}
