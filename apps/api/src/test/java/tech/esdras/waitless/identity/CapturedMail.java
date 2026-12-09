package tech.esdras.waitless.identity;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import tech.esdras.waitless.identity.application.SignInMailer;
import tech.esdras.waitless.identity.domain.Email;

/** Keeps sign-in emails in memory instead of sending them, so tests can follow the link. */
public class CapturedMail implements SignInMailer {

    public record Sent(String to, String link, Language language) {

        public String token() {
            return link.substring(link.indexOf("#token=") + "#token=".length());
        }
    }

    private final List<Sent> sent = new CopyOnWriteArrayList<>();

    @Override
    public void sendSignInLink(Email to, String link, Language language) {
        sent.add(new Sent(to.value(), link, language));
    }

    public List<Sent> to(String email) {
        return sent.stream().filter(mail -> mail.to().equals(email)).toList();
    }
}
