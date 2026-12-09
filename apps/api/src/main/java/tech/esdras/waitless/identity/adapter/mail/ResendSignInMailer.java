package tech.esdras.waitless.identity.adapter.mail;

import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import tech.esdras.waitless.identity.application.SignInMailer;
import tech.esdras.waitless.identity.domain.Email;

/** Sends through Resend's HTTP API, which works where outbound SMTP ports are closed. */
public final class ResendSignInMailer implements SignInMailer {

    private final RestClient http;
    private final SignInEmail email;
    private final String from;

    public ResendSignInMailer(SignInEmail email, String from, String apiKey) {
        this.http = RestClient.builder().baseUrl("https://api.resend.com")
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .build();
        this.email = email;
        this.from = from;
    }

    @Override
    public void sendSignInLink(Email to, String link, Language language) {
        var rendered = email.render(link, language);
        http.post().uri("/emails")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "from", from,
                        "to", List.of(to.value()),
                        "subject", rendered.subject(),
                        "text", rendered.text(),
                        "html", rendered.html()))
                .retrieve()
                .toBodilessEntity();
    }
}
