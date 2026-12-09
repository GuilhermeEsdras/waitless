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
 && java -Djarmode=tools -jar apps/api/build/libs/api.jar extract --layers --launcher --destination /layers

FROM eclipse-temurin:25-jre
RUN groupadd --system waitless && useradd --system --gid waitless --home /app waitless
WORKDIR /app
# Layers from least to most often changed, so a code change only replaces the last one.
COPY --from=build /layers/dependencies/ ./
COPY --from=build /layers/spring-boot-loader/ ./
COPY --from=build /layers/snapshot-dependencies/ ./
COPY --from=build /layers/application/ ./
USER waitless
EXPOSE 8080
# Sized for a 512 MB container: serial GC, C1 only, small thread stacks.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k"
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
