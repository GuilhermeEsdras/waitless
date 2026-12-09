package tech.esdras.waitless.mail;

import jakarta.mail.MessagingException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;

/** Sends over SMTP. Locally that is Mailpit (infra/compose.yaml), which shows every email at :8025. */
final class SmtpMailSender implements MailSender {

    private final JavaMailSender sender;
    private final String from;

    SmtpMailSender(JavaMailSender sender, String from) {
        this.sender = sender;
        this.from = from;
    }

    @Override
    public void send(OutgoingEmail email) {
        var message = sender.createMimeMessage();
        try {
            var helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(from);
            helper.setTo(email.to());
            helper.setSubject(email.subject());
            helper.setText(email.text(), email.html());
        } catch (MessagingException e) {
            throw new MailSendException("Could not build the email", e);
        }
        sender.send(message);
    }
}
