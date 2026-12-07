package tech.esdras.waitless;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/**
 * The OpenAPI document in contracts/openapi is what the web generates its types from, so it must match the code.
 * After changing the HTTP API, rewrite it with {@code ./gradlew :apps:api:test --tests '*OpenApiContractIT' -Popenapi.update}.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.kafka.properties.schema.registry.url=mock://waitless-test",
        "waitless.demo.enabled=false"
})
@Import(TestcontainersConfiguration.class)
class OpenApiContractIT {

    static final Path CONTRACT = Path.of("../../contracts/openapi/waitless-api.yaml");

    @Value("${local.server.port}")
    int port;

    @Test
    void theCommittedContractMatchesTheCode() throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/v3/api-docs.yaml")).build();
        var served = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString()).body();

        if (Boolean.getBoolean("openapi.update")) {
            Files.createDirectories(CONTRACT.getParent());
            Files.writeString(CONTRACT, served);
        }

        assertThat(CONTRACT).as("contracts/openapi is missing; run with -Popenapi.update").exists();
        assertThat(Files.readString(CONTRACT))
                .as("contracts/openapi is out of date; run ./gradlew :apps:api:test --tests '*OpenApiContractIT' -Popenapi.update")
                .isEqualTo(served);
    }
}
