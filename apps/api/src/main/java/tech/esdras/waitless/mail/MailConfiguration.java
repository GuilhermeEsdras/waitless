package tech.esdras.waitless.mail;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import tech.esdras.waitless.WaitlessProperties;
import tools.jackson.databind.json.JsonMapper;

@Configuration(proxyBeanMethods = false)
class MailConfiguration {

    /** Resend's HTTP API when a key is set (production), plain SMTP otherwise (Mailpit, locally). */
    @Bean
    MailSender outgoingMail(WaitlessProperties properties, ObjectProvider<JavaMailSender> smtp) {
        var mail = properties.mail();
        if (mail.resendApiKey() != null && !mail.resendApiKey().isBlank()) {
            return new ResendMailSender(mail.from(), mail.resendApiKey());
        }
        return new SmtpMailSender(smtp.getObject(), mail.from());
    }

    @Bean
    EmailCopy emailCopy(JsonMapper json) {
        return new EmailCopy(json);
    }
}
