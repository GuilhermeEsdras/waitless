package tech.esdras.waitless;

import io.swagger.v3.core.converter.AnnotatedType;
import io.swagger.v3.core.converter.ModelConverter;
import io.swagger.v3.core.converter.ModelConverterContext;
import io.swagger.v3.oas.models.media.Schema;
import java.lang.reflect.RecordComponent;
import java.lang.reflect.Type;
import java.util.Iterator;
import java.util.List;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JavaType;

/**
 * Records always serialize every component, so each one is required in the OpenAPI document, and a component
 * marked with JSpecify's {@code @Nullable} may be null. The generated TypeScript types then match the JSON exactly.
 */
@Component
class RecordSchemas implements ModelConverter {

    @Override
    public @Nullable Schema<?> resolve(
            AnnotatedType type, ModelConverterContext context, Iterator<ModelConverter> chain) {
        Schema<?> schema = chain.hasNext() ? chain.next().resolve(type, context, chain) : null;
        var record = recordClass(type.getType());
        if (schema == null || record == null) {
            return schema;
        }
        var model =
                schema.get$ref() == null ? schema : context.getDefinedModels().get(nameOf(schema.get$ref()));
        if (model == null || model.getProperties() == null) {
            return schema;
        }
        for (RecordComponent component : record.getRecordComponents()) {
            var property = model.getProperties().get(component.getName());
            if (property == null) {
                continue;
            }
            if (component.getAnnotatedType().isAnnotationPresent(Nullable.class)) {
                if (property.get$ref() != null) {
                    // A reference cannot carry a type of its own: "this object or null" is an anyOf.
                    var nullType = new Schema<>();
                    nullType.addType("null");
                    model.getProperties()
                            .put(
                                    component.getName(),
                                    new Schema<>().anyOf(List.of(new Schema<>().$ref(property.get$ref()), nullType)));
                } else {
                    property.addType("null");
                }
            } else if (model.getRequired() == null || !model.getRequired().contains(component.getName())) {
                model.addRequiredItem(component.getName());
            }
        }
        return schema;
    }

    private static @Nullable Class<?> recordClass(Type type) {
        Class<?> raw = type instanceof Class<?> c ? c : type instanceof JavaType j ? j.getRawClass() : null;
        return raw != null && raw.isRecord() ? raw : null;
    }

    private static String nameOf(String ref) {
        return ref.substring(ref.lastIndexOf('/') + 1);
    }
}
