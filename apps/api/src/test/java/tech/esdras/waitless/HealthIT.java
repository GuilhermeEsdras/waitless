package tech.esdras.waitless;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;

/**
 * The host's health check decides whether a deploy goes live. It must not depend on an SMTP
 * server: production sends mail over Resend's HTTP API, and there is none here either.
 */
@IntegrationTest
class HealthIT {

    @Value("${local.server.port}")
    int port;

    @Test
    void isUpWithoutAnSmtpServer() throws Exception {
        try (var http = HttpClient.newHttpClient()) {
            var response = http.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/actuator/health"))
                            .build(),
                    HttpResponse.BodyHandlers.ofString());

            assertThat(response.statusCode()).isEqualTo(200);
            assertThat(response.body()).contains("\"status\":\"UP\"");

            var liveness = http.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/actuator/health/liveness"))
                            .build(),
                    HttpResponse.BodyHandlers.ofString());

            assertThat(liveness.statusCode()).isEqualTo(200);
            assertThat(liveness.body()).contains("\"status\":\"UP\"");
        }
    }
}
