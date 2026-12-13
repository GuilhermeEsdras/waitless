package tech.esdras.waitless;

import java.time.Clock;
import java.time.Duration;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration(proxyBeanMethods = false)
class WebConfiguration {

    /**
     * A strict allow-list of web origins. Credentials are allowed so the session cookie travels on
     * sign-in calls; the web and the API share a site, so the cookie stays first-party.
     */
    @Bean
    CorsConfigurationSource corsConfigurationSource(WaitlessProperties properties) {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(properties.webOrigins());
        cors.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE"));
        cors.setAllowedHeaders(List.of(
                "Content-Type", "Idempotency-Key", "X-Staff-Key", "X-Display-Token", "Last-Event-ID", "X-XSRF-TOKEN"));
        cors.setAllowCredentials(true);
        cors.setMaxAge(Duration.ofHours(1));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
