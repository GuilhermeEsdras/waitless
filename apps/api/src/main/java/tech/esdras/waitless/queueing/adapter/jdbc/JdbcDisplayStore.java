package tech.esdras.waitless.queueing.adapter.jdbc;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.queueing.application.DisplayStore;
import tech.esdras.waitless.queueing.domain.PairingCode;
import tech.esdras.waitless.queueing.domain.QueueCode;

@Component
class JdbcDisplayStore implements DisplayStore {

    private final JdbcClient jdbc;

    JdbcDisplayStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean insertPending(UUID id, byte[] tokenHash, PairingCode code, Instant expiresAt) {
        return jdbc.sql("""
                insert into display (id, token_hash, pairing_code, pairing_expires_at) values (:id, :hash, :code, :expires)
                on conflict (pairing_code) do nothing
                """)
                        .param("id", id)
                        .param("hash", tokenHash)
                        .param("code", code.value())
                        .param("expires", Timestamp.from(expiresAt))
                        .update()
                == 1;
    }

    @Override
    public void deleteExpiredPairings(Instant now) {
        jdbc.sql("delete from display where queue_id is null and pairing_expires_at <= :now")
                .param("now", Timestamp.from(now))
                .update();
    }

    @Override
    public Optional<DisplayState> findByToken(byte[] tokenHash) {
        return jdbc.sql("""
                select d.id, d.pairing_code, d.pairing_expires_at, q.public_code
                from display d left join queue q on q.id = d.queue_id
                where d.token_hash = :hash and (d.queue_id is null or q.archived_at is null)
                """)
                .param("hash", tokenHash)
                .query((rs, i) -> {
                    var pairing = rs.getString(2);
                    var expires = rs.getTimestamp(3);
                    var queue = rs.getString(4);
                    return new DisplayState(
                            rs.getObject(1, UUID.class),
                            pairing == null ? null : new PairingCode(pairing),
                            expires == null ? null : expires.toInstant(),
                            queue == null ? null : new QueueCode(queue));
                })
                .optional();
    }

    @Override
    public void touch(UUID id, Instant now) {
        jdbc.sql("update display set last_seen_at = :now where id = :id")
                .param("id", id)
                .param("now", Timestamp.from(now))
                .update();
    }

    @Override
    public Optional<UUID> pair(PairingCode code, UUID queueId, Instant now) {
        return jdbc.sql("""
                update display set queue_id = :queue, pairing_code = null, pairing_expires_at = null, paired_at = :now
                where pairing_code = :code and queue_id is null and pairing_expires_at > :now
                returning id
                """)
                .param("queue", queueId)
                .param("code", code.value())
                .param("now", Timestamp.from(now))
                .query(UUID.class)
                .optional();
    }

    @Override
    public int countPaired(UUID queueId) {
        return jdbc.sql("select count(*) from display where queue_id = :queue")
                .param("queue", queueId)
                .query(Integer.class)
                .single();
    }

    @Override
    public List<PairedDisplay> paired(UUID queueId) {
        return jdbc.sql("select id, paired_at, last_seen_at from display where queue_id = :queue order by paired_at")
                .param("queue", queueId)
                .query((rs, i) -> {
                    var seen = rs.getTimestamp(3);
                    return new PairedDisplay(
                            rs.getObject(1, UUID.class),
                            rs.getTimestamp(2).toInstant(),
                            seen == null ? null : seen.toInstant());
                })
                .list();
    }

    @Override
    public boolean unpair(UUID queueId, UUID displayId) {
        return jdbc.sql("delete from display where id = :id and queue_id = :queue")
                        .param("id", displayId)
                        .param("queue", queueId)
                        .update()
                == 1;
    }
}
