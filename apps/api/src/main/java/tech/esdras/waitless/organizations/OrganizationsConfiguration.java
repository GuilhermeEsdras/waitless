package tech.esdras.waitless.organizations;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tech.esdras.waitless.organizations.application.OrganizationStore;
import tech.esdras.waitless.organizations.application.Places;

/** Wires the framework-free use cases to their adapters. */
@Configuration(proxyBeanMethods = false)
class OrganizationsConfiguration {

    @Bean
    Places places(OrganizationStore store) {
        return new Places(store);
    }
}
