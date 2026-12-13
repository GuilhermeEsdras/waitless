package tech.esdras.waitless;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** The HTTP contract, served at /v3/api-docs and kept in contracts/openapi by OpenApiContractTest. */
@Configuration(proxyBeanMethods = false)
class OpenApiConfiguration {

    @Bean
    OpenAPI waitlessOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Waitless API")
                        .version("1")
                        .description("Virtual queues: take a ticket, call the next one, follow the line live.")
                        .license(new License()
                                .name("MIT")
                                .url("https://github.com/GuilhermeEsdras/waitless/blob/main/LICENSE")))
                .addServersItem(new Server().url("https://waitless-api.esdras.tech"));
    }
}
