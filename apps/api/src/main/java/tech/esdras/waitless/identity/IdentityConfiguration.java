package tech.esdras.waitless.identity;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.identity.application.AccountDirectory;
import tech.esdras.waitless.identity.application.AccountStore;
import tech.esdras.waitless.identity.application.SignIn;
import tech.esdras.waitless.identity.application.SignInMailer;
import tech.esdras.waitless.identity.application.SignInTokenStore;

/** Wires the framework-free sign-in use cases to their adapters. */
@Configuration(proxyBeanMethods = false)
class IdentityConfiguration {

    @Bean
    SignIn signIn(
            AccountStore accounts,
            SignInTokenStore tokens,
            SignInMailer mailer,
            WaitlessProperties properties,
            Clock clock) {
        return new SignIn(accounts, tokens, mailer, properties.webUrl(), clock);
    }

    @Bean
    Accounts accounts(AccountStore store) {
        return new AccountDirectory(store);
    }
}
