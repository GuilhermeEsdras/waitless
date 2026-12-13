package tech.esdras.waitless.mail;

import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;

/** Sends through Resend's HTTP API, which works where outbound SMTP ports are closed. */
final class ResendMailSender implements MailSender {

    private final RestClient http;
    private final String from;

    ResendMailSender(String from, String apiKey) {
        this.http = RestClient.builder()
                .baseUrl("https://api.resend.com")
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .build();
        this.from = from;
    }

    @Override
    public void send(OutgoingEmail email) {
        http.post()
                .uri("/emails")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "from", from,
                        "to", List.of(email.to()),
                        "subject", email.subject(),
                        "text", email.text(),
                        "html", email.html()))
                .retrieve()
                .toBodilessEntity();
    }
}
