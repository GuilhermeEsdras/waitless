# Built from the repository root: docker build -f apps/api/Dockerfile .
FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY gradlew settings.gradle.kts build.gradle.kts gradle.properties ./
COPY gradle gradle
COPY build-logic build-logic
COPY contracts contracts
COPY apps/api apps/api
# The sign-in email reads its words from the web app's message files.
COPY apps/web/messages apps/web/messages
RUN ./gradlew :apps:api:bootJar --no-daemon --no-configuration-cache -x test \
 && java -Djarmode=tools -jar apps/api/build/libs/api.jar extract --destination /app

FROM eclipse-temurin:25-jre
RUN groupadd --system waitless && useradd --system --gid waitless --home /app waitless
WORKDIR /app
# Libraries change rarely, so keep them in their own layer ahead of the application jar.
COPY --from=build /app/lib/ ./lib/
COPY --from=build /app/api.jar ./api.jar
RUN chown -R waitless:waitless /app
USER waitless
# Pre-train a Java 25 AOT cache (JEP 514) with matching VM flags to cut cold-start time on 512 MB hosts.
# The heap is fixed at 70% of 512 MB: a percentage would follow the build machine, and a heap above
# 32 GB turns compressed oops off, which makes the running API reject the whole cache.
RUN java -Xmx358m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k \
    -XX:AOTCacheOutput=/app/application.aot \
    -Dspring.context.exit=onRefresh \
    -jar /app/api.jar \
    --spring.flyway.enabled=false \
    --spring.datasource.hikari.initialization-fail-timeout=-1 \
    --spring.datasource.hikari.connection-timeout=1000 \
    --spring.autoconfigure.exclude=org.springframework.modulith.events.jdbc.JdbcEventPublicationAutoConfiguration,org.springframework.modulith.events.config.EventPublicationAutoConfiguration \
    --spring.modulith.events.republish-outstanding-events-on-restart=false \
    --spring.kafka.admin.auto-create=false \
    --spring.kafka.admin.fail-fast=false \
    --spring.kafka.listener.auto-startup=false \
    --spring.kafka.streams.auto-startup=false \
    --waitless.demo.enabled=false
EXPOSE 8080
# Sized for a 512 MB container: serial GC, C1 only, small thread stacks, plus the pre-trained AOT cache.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k -XX:AOTCache=/app/application.aot"
ENTRYPOINT ["java", "-jar", "/app/api.jar"]
