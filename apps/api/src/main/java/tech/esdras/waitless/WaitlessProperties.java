package tech.esdras.waitless;

import java.util.List;
import java.util.Locale;
import org.jspecify.annotations.Nullable;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * App settings bound from {@code waitless.*}.
 *
 * @param webOrigins browser origins allowed to call the API (strict CORS allow-list)
 * @param webUrl where the web app lives, base path included; sign-in links point there
 * @param tokenPepper server secret mixed into ticket tokens; only token hashes are stored
 * @param demo the public demo queue served by a bot
 * @param mail who sign-in emails come from, and the Resend key that sends them in production
 * @param google the Google OAuth client; Google sign-in is off while it is blank
 * @param push Web Push VAPID keys and contact subject
 * @param admin superadmin account allow-list
 */
@ConfigurationProperties("waitless")
public record WaitlessProperties(
        List<String> webOrigins,
        String webUrl,
        String tokenPepper,
        Demo demo,
        Mail mail,
        Google google,
        @Nullable Push push,
        @Nullable Admin admin,
        @Nullable RateLimit rateLimit) {

    public boolean isAdmin(@Nullable String email) {
        return admin != null && admin.isAdmin(email);
    }

    public record Demo(boolean enabled, String code, long tickMillis) {}

    public record Mail(String from, @Nullable String resendApiKey) {}

    public record Google(
            @Nullable String clientId, @Nullable String clientSecret) {

        public boolean enabled() {
            return clientId != null && !clientId.isBlank() && clientSecret != null && !clientSecret.isBlank();
        }
    }

    public record Push(
            @Nullable String publicKey,
            @Nullable String privateKey,
            @Nullable String subject) {

        public boolean enabled() {
            return publicKey != null
                    && !publicKey.isBlank()
                    && privateKey != null
                    && !privateKey.isBlank()
                    && subject != null
                    && !subject.isBlank();
        }
    }

    public record Admin(@Nullable List<String> emails) {

        public boolean isAdmin(@Nullable String email) {
            if (email == null || email.isBlank() || emails == null || emails.isEmpty()) {
                return false;
            }
            var normalized = email.trim().toLowerCase(Locale.ROOT);
            return emails.stream()
                    .filter(e -> e != null && !e.isBlank())
                    .map(e -> e.trim().toLowerCase(Locale.ROOT))
                    .anyMatch(normalized::equals);
        }
    }

    public record RateLimit(boolean enabled, int queuesPerHour, int ticketsPerMinute) {}
}
