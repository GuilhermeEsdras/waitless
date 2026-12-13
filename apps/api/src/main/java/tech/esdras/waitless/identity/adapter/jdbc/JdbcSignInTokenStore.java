package tech.esdras.waitless.identity.adapter.jdbc;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tech.esdras.waitless.identity.application.SignInTokenStore;
import tech.esdras.waitless.identity.domain.Email;

@Repository
class JdbcSignInTokenStore implements SignInTokenStore {

    private final JdbcClient jdbc;

    JdbcSignInTokenStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public int liveCount(Email email, Instant now) {
        jdbc.sql("delete from sign_in_token where email = :email and expires_at <= :now")
                .param("email", email.value())
                .param("now", Timestamp.from(now))
                .update();
        return jdbc.sql("select count(*) from sign_in_token where email = :email")
                .param("email", email.value())
                .query(Integer.class)
                .single();
    }

    @Override
    public void save(byte[] tokenHash, Email email, Instant expiresAt) {
        jdbc.sql("insert into sign_in_token (token_hash, email, expires_at) values (:hash, :email, :expiresAt)")
                .param("hash", tokenHash)
                .param("email", email.value())
                .param("expiresAt", Timestamp.from(expiresAt))
                .update();
    }

    @Override
    public Optional<Email> consume(byte[] tokenHash, Instant now) {
        // Delete and read in one statement: two clicks on the same link sign in at most once.
        return jdbc.sql("delete from sign_in_token where token_hash = :hash and expires_at > :now returning email")
                .param("hash", tokenHash)
                .param("now", Timestamp.from(now))
                .query((rs, row) -> new Email(rs.getString("email")))
                .optional();
    }

    @Override
    public void deleteAll(Email email) {
        jdbc.sql("delete from sign_in_token where email = :email")
                .param("email", email.value())
                .update();
    }
}
