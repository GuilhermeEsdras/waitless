package tech.esdras.waitless.identity.adapter.jdbc;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tech.esdras.waitless.identity.application.AccountStore;
import tech.esdras.waitless.identity.domain.Account;
import tech.esdras.waitless.identity.domain.Email;

@Repository
class JdbcAccountStore implements AccountStore {

    private final JdbcClient jdbc;

    JdbcAccountStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Account upsert(Email email, @Nullable String name) {
        // One statement, so two first sign-ins at the same moment still make one account.
        return jdbc.sql("""
                insert into account (id, email, name) values (:id, :email, :name)
                on conflict (email) do update set name = coalesce(account.name, excluded.name)
                returning id, email, name, suspended_at
                """)
                .param("id", UUID.randomUUID())
                .param("email", email.value())
                .param("name", name)
                .query(JdbcAccountStore::map)
                .single();
    }

    @Override
    public Optional<Account> find(UUID id) {
        return jdbc.sql("select id, email, name, suspended_at from account where id = :id")
                .param("id", id)
                .query(JdbcAccountStore::map)
                .optional();
    }

    @Override
    public List<Account> findAll(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("select id, email, name, suspended_at from account where id in (:ids)")
                .param("ids", ids)
                .query(JdbcAccountStore::map)
                .list();
    }

    private static Account map(ResultSet rs, int row) throws SQLException {
        return new Account(
                rs.getObject("id", UUID.class),
                new Email(rs.getString("email")),
                rs.getString("name"),
                rs.getTimestamp("suspended_at") != null);
    }
}
