package tech.esdras.waitless.identity;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Pattern;
import tech.esdras.waitless.mail.MailSender;
import tech.esdras.waitless.mail.OutgoingEmail;

/** Keeps every outgoing email in memory instead of sending it, so tests can read it and follow its link. */
public class CapturedMail implements MailSender {

    private static final Pattern LINK = Pattern.compile("https?://\\S+");
    private static final Pattern LANG = Pattern.compile("<html lang=\"([^\"]+)\"");

    public record Sent(String to, String subject, String text, String html) {

        public String link() {
            var matcher = LINK.matcher(text);
            return matcher.find() ? matcher.group() : "";
        }

        public String token() {
            return link().substring(link().indexOf("#token=") + "#token=".length());
        }

        public String language() {
            var matcher = LANG.matcher(html);
            return matcher.find() ? matcher.group(1) : "";
        }
    }

    private final List<Sent> sent = new CopyOnWriteArrayList<>();

    @Override
    public void send(OutgoingEmail email) {
        sent.add(new Sent(email.to(), email.subject(), email.text(), email.html()));
    }

    public List<Sent> to(String email) {
        return sent.stream().filter(mail -> mail.to().equals(email)).toList();
    }
}
