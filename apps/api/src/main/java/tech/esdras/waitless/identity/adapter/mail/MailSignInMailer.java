package tech.esdras.waitless.identity.adapter.mail;

import java.util.Map;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.identity.application.SignInMailer;
import tech.esdras.waitless.identity.domain.Email;
import tech.esdras.waitless.mail.EmailCopy;
import tech.esdras.waitless.mail.MailSender;

/** The sign-in email, in the reader's language, through whichever sender this environment uses. */
@Component
class MailSignInMailer implements SignInMailer {

    private final MailSender sender;
    private final EmailCopy copy;

    MailSignInMailer(MailSender sender, EmailCopy copy) {
        this.sender = sender;
        this.copy = copy;
    }

    @Override
    public void sendSignInLink(Email to, String link, Language language) {
        var template = copy.template(language.tag(), "signIn", Map.of());
        sender.send(copy.render(to.value(), language.tag(), template, link));
    }
}
