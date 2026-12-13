package tech.esdras.waitless.mail;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.util.HtmlUtils;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Emails in the brand, in English or Brazilian Portuguese. Their words come from the web app's
 * message files ({@code apps/web/messages}, copied into the jar at build time), the one place UI
 * copy lives. Placeholders like {@code {organization}} are filled in plain, then escaped for HTML.
 */
public final class EmailCopy {

    public static final List<String> LANGUAGES = List.of("en", "pt-BR");

    /** The words of one email: what it says, the button, and why the reader got it. */
    public record Template(String subject, String title, String body, String button, String footer) {}

    private final Map<String, JsonNode> emails = new HashMap<>();

    EmailCopy(JsonMapper json) {
        for (String language : LANGUAGES) {
            var resource = new ClassPathResource("messages/" + language + ".json");
            try (var in = resource.getInputStream()) {
                emails.put(language, json.readTree(in).required("email"));
            } catch (IOException e) {
                throw new UncheckedIOException("Missing email copy in " + resource.getPath(), e);
            }
        }
    }

    /** Unknown or missing language tags fall back to English, the source language. */
    public static String language(String tag) {
        return LANGUAGES.stream()
                .filter(language -> language.equalsIgnoreCase(tag))
                .findFirst()
                .orElse("en");
    }

    /** Reads {@code email.<prefix>Subject}, {@code ...Title}, {@code ...Body}, {@code ...Button} and {@code ...Footer}. */
    public Template template(String language, String prefix, Map<String, String> values) {
        var email = emails.get(language(language));
        return new Template(
                fill(email, prefix + "Subject", values),
                fill(email, prefix + "Title", values),
                fill(email, prefix + "Body", values),
                fill(email, prefix + "Button", values),
                fill(email, prefix + "Footer", values));
    }

    /** One phrase from the {@code email} messages, like a role's name. */
    public String text(String language, String key) {
        return emails.get(language(language)).required(key).asString();
    }

    public OutgoingEmail render(String to, String language, Template copy, String link) {
        var text = copy.title() + "\n\n" + copy.body() + "\n\n" + link + "\n\n" + copy.footer() + "\n";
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
                """.formatted(
                        language(language),
                        esc(copy.title()),
                        esc(copy.body()),
                        esc(link),
                        esc(copy.button()),
                        esc(copy.footer()));
        return new OutgoingEmail(to, copy.subject(), text, html);
    }

    private static String fill(JsonNode email, String key, Map<String, String> values) {
        var text = email.required(key).asString();
        for (var value : values.entrySet()) {
            text = text.replace("{" + value.getKey() + "}", value.getValue());
        }
        return text;
    }

    private static String esc(String value) {
        return HtmlUtils.htmlEscape(value);
    }
}
