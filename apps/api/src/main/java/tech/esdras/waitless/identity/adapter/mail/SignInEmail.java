package tech.esdras.waitless.identity.adapter.mail;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.util.HtmlUtils;
import tech.esdras.waitless.identity.application.SignInMailer.Language;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * The sign-in email in each language. Its words come from the web app's message files
 * ({@code apps/web/messages}, copied into the jar at build time), the one place UI copy lives.
 */
public final class SignInEmail {

    public record Rendered(String subject, String text, String html) {}

    private record Copy(String subject, String title, String body, String button, String ignore) {}

    private final Map<Language, Copy> copies = new EnumMap<>(Language.class);

    public SignInEmail(JsonMapper json) {
        for (Language language : Language.values()) {
            copies.put(language, load(json, language));
        }
    }

    public Rendered render(String link, Language language) {
        var copy = copies.get(language);
        var text = copy.title() + "\n\n" + copy.body() + "\n\n" + link + "\n\n" + copy.ignore() + "\n";
        var href = HtmlUtils.htmlEscape(link);
        var html = """
                <!doctype html>
                <html lang="%s"><body style="margin:0;background:#f8f9fb;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#0e1525">
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:18px;padding:32px">
                <tr><td style="font-weight:600;font-size:18px;letter-spacing:-0.02em">waitless</td></tr>
                <tr><td style="padding-top:24px;font-weight:600;font-size:26px;line-height:1.15;letter-spacing:-0.03em">%s</td></tr>
                <tr><td style="padding-top:12px;font-size:16px;line-height:1.5;color:#4a5468">%s</td></tr>
                <tr><td style="padding-top:28px"><a href="%s" style="display:inline-block;background:#2f4ae0;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px 28px;border-radius:999px">%s</a></td></tr>
                <tr><td style="padding-top:28px;font-size:13px;line-height:1.5;color:#4a5468">%s</td></tr>
                </table></td></tr></table></body></html>
                """.formatted(language.tag(), esc(copy.title()), esc(copy.body()), href, esc(copy.button()), esc(copy.ignore()));
        return new Rendered(copy.subject(), text, html);
    }

    private static Copy load(JsonMapper json, Language language) {
        var resource = new ClassPathResource("messages/" + language.tag() + ".json");
        try (var in = resource.getInputStream()) {
            JsonNode email = json.readTree(in).required("email");
            return new Copy(text(email, "signInSubject"), text(email, "signInTitle"), text(email, "signInBody"),
                    text(email, "signInButton"), text(email, "signInIgnore"));
        } catch (IOException e) {
            throw new UncheckedIOException("Missing email copy in " + resource.getPath(), e);
        }
    }

    private static String text(JsonNode node, String key) {
        return node.required(key).asString();
    }

    private static String esc(String value) {
        return HtmlUtils.htmlEscape(value);
    }
}
