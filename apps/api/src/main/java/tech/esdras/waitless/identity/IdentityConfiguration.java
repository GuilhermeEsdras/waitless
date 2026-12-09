package tech.esdras.waitless.identity;

import java.time.Clock;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.identity.adapter.mail.ResendSignInMailer;
import tech.esdras.waitless.identity.adapter.mail.SignInEmail;
import tech.esdras.waitless.identity.adapter.mail.SmtpSignInMailer;
import tech.esdras.waitless.identity.application.AccountStore;
import tech.esdras.waitless.identity.application.SignIn;
import tech.esdras.waitless.identity.application.SignInMailer;
import tech.esdras.waitless.identity.application.SignInTokenStore;
import tools.jackson.databind.json.JsonMapper;

/** Wires the framework-free sign-in use cases to their adapters. */
@Configuration(proxyBeanMethods = false)
class IdentityConfiguration {

    /** Resend's HTTP API when a key is set (production), plain SMTP otherwise (Mailpit, locally). */
    @Bean
    SignInMailer signInMailer(WaitlessProperties properties, JsonMapper json,
                              ObjectProvider<JavaMailSender> smtp) {
        var email = new SignInEmail(json);
        var mail = properties.mail();
        if (mail.resendApiKey() != null && !mail.resendApiKey().isBlank()) {
            return new ResendSignInMailer(email, mail.from(), mail.resendApiKey());
        }
        return new SmtpSignInMailer(smtp.getObject(), email, mail.from());
    }

    @Bean
    SignIn signIn(AccountStore accounts, SignInTokenStore tokens, SignInMailer mailer, WaitlessProperties properties, Clock clock) {
        return new SignIn(accounts, tokens, mailer, properties.webUrl(), clock);
    }
}
