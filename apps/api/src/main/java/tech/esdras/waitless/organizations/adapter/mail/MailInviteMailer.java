package tech.esdras.waitless.organizations.adapter.mail;

import java.util.Map;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.mail.EmailCopy;
import tech.esdras.waitless.mail.MailSender;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.application.InviteMailer;

@Component
class MailInviteMailer implements InviteMailer {

    private final MailSender sender;
    private final EmailCopy copy;

    MailInviteMailer(MailSender sender, EmailCopy copy) {
        this.sender = sender;
        this.copy = copy;
    }

    @Override
    public void sendInvite(
            String to, String link, String organizationName, String inviterName, Role role, String language) {
        // The role reads as a word in the email's language, from the same message files as the dashboard.
        var roleName = copy.text(language, "role" + role.name());
        var template = copy.template(
                language, "invite", Map.of("organization", organizationName, "inviter", inviterName, "role", roleName));
        sender.send(copy.render(to, language, template, link));
    }
}
