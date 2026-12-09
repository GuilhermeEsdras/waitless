package tech.esdras.waitless.identity.adapter.mail;

import jakarta.mail.MessagingException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import tech.esdras.waitless.identity.application.SignInMailer;
import tech.esdras.waitless.identity.domain.Email;

/** Sends over SMTP. Locally that is Mailpit (infra/compose.yaml), which shows every email at :8025. */
public final class SmtpSignInMailer implements SignInMailer {

    private final JavaMailSender sender;
    private final SignInEmail email;
    private final String from;

    public SmtpSignInMailer(JavaMailSender sender, SignInEmail email, String from) {
        this.sender = sender;
        this.email = email;
        this.from = from;
    }

    @Override
    public void sendSignInLink(Email to, String link, Language language) {
        var rendered = email.render(link, language);
        var message = sender.createMimeMessage();
        try {
            var helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(from);
            helper.setTo(to.value());
            helper.setSubject(rendered.subject());
            helper.setText(rendered.text(), rendered.html());
        } catch (MessagingException e) {
            throw new MailSendException("Could not build the sign-in email", e);
        }
        sender.send(message);
    }
}
