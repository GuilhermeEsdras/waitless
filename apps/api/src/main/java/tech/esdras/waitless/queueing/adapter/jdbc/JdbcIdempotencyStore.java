package tech.esdras.waitless.queueing.adapter.jdbc;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.queueing.application.IdempotencyStore;

@Component
class JdbcIdempotencyStore implements IdempotencyStore {

    private final JdbcClient jdbc;

    JdbcIdempotencyStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean claim(String scope, String key) {
        // A concurrent insert of the same key waits here until the first transaction ends.
        return jdbc.sql("insert into idempotency_key (scope, key) values (:scope, :key) on conflict do nothing")
                        .param("scope", scope)
                        .param("key", key)
                        .update()
                == 1;
    }

    @Override
    public Optional<UUID> result(String scope, String key) {
        return jdbc.sql(
                        "select result_id from idempotency_key where scope = :scope and key = :key and result_id is not null")
                .param("scope", scope)
                .param("key", key)
                .query(UUID.class)
                .optional();
    }

    @Override
    public void complete(String scope, String key, UUID resultId) {
        jdbc.sql("update idempotency_key set result_id = :result where scope = :scope and key = :key")
                .param("result", resultId)
                .param("scope", scope)
                .param("key", key)
                .update();
    }

    @Override
    public int deleteOlderThan(Instant cutoff) {
        return jdbc.sql("delete from idempotency_key where created_at < :cutoff")
                .param("cutoff", Timestamp.from(cutoff))
                .update();
    }
}
