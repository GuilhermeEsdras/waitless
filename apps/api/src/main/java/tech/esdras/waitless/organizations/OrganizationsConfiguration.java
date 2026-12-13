package tech.esdras.waitless.organizations;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.identity.Accounts;
import tech.esdras.waitless.organizations.application.InviteMailer;
import tech.esdras.waitless.organizations.application.OrganizationStore;
import tech.esdras.waitless.organizations.application.Places;
import tech.esdras.waitless.organizations.application.Team;
import tech.esdras.waitless.organizations.application.TeamStore;
import tech.esdras.waitless.organizations.application.UnitOfWork;

/** Wires the framework-free use cases to their adapters. */
@Configuration(proxyBeanMethods = false)
class OrganizationsConfiguration {

    @Bean
    Places places(OrganizationStore store) {
        return new Places(store);
    }

    @Bean
    Team team(
            OrganizationStore organizations,
            TeamStore team,
            Accounts accounts,
            InviteMailer mailer,
            UnitOfWork organizationsUnitOfWork,
            WaitlessProperties properties,
            Clock clock) {
        return new Team(organizations, team, accounts, mailer, organizationsUnitOfWork, properties.webUrl(), clock);
    }
}
