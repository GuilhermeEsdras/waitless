package tech.esdras.waitless.organizations.internal;

import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.organizations.Organizations;

@Component
class JdbcOrganizations implements Organizations {

    private final JdbcClient jdbc;

    JdbcOrganizations(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public UUID createGuest(String name) {
        var id = UUID.randomUUID();
        jdbc.sql("insert into organization (id, name) values (:id, :name)")
                .param("id", id)
                .param("name", name)
                .update();
        return id;
    }
}
