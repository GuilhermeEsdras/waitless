package tech.esdras.waitless;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * App settings bound from {@code waitless.*}.
 *
 * @param webOrigins browser origins allowed to call the API (strict CORS allow-list)
 * @param tokenPepper server secret mixed into ticket tokens; only token hashes are stored
 * @param demo the public demo queue served by a bot
 */
@ConfigurationProperties("waitless")
public record WaitlessProperties(List<String> webOrigins, String tokenPepper, Demo demo) {

    public record Demo(boolean enabled, String code, long tickMillis) {}
}
