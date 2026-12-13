package tech.esdras.waitless.errors;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import java.util.List;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.stereotype.Component;

/** Documents the RFC 9457 problem responses from {@link ProblemHandler}, with every {@link ErrorCode} as an enum. */
@Component
class ProblemSchemas implements OpenApiCustomizer {

    @Override
    public void customise(OpenAPI openApi) {
        var codes = new StringSchema();
        codes.description("Stable error code; the web maps each one to a translated message.");
        for (ErrorCode code : ErrorCode.values()) {
            codes.addEnumItem(code.name());
        }
        var problem = new ObjectSchema()
                .addProperty("title", new StringSchema())
                .addProperty("status", new IntegerSchema())
                .addProperty("detail", new StringSchema())
                .addProperty("code", new Schema<>().$ref("#/components/schemas/ErrorCode"))
                .required(List.of("status", "code"));
        openApi.getComponents().addSchemas("ErrorCode", codes).addSchemas("Problem", problem);

        var response = new ApiResponse()
                .description("The request was refused; see code")
                .content(new Content()
                        .addMediaType(
                                "application/problem+json",
                                new MediaType().schema(new Schema<>().$ref("#/components/schemas/Problem"))));
        openApi.getPaths()
                .values()
                .forEach(path -> path.readOperations()
                        .forEach(operation -> operation.getResponses().addApiResponse("4XX", response)));
    }
}
