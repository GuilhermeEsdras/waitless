package tech.esdras.waitless.queueing.adapter.jdbc;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tech.esdras.waitless.queueing.application.QueueStore;
import tech.esdras.waitless.queueing.domain.Queue;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;

@Component
class JdbcQueueStore implements QueueStore {

    private final JdbcClient jdbc;

    JdbcQueueStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void insert(Queue queue, byte[] staffKeyHash) {
        jdbc.sql("""
                insert into queue (id, organization_id, name, prefix, public_code, staff_key_hash, status, sequence, time_zone)
                values (:id, :org, :name, :prefix, :code, :hash, :status, :sequence, :zone)
                """)
                .param("id", queue.id())
                .param("org", queue.organizationId())
                .param("name", queue.name())
                .param("prefix", String.valueOf(queue.prefix()))
                .param("code", queue.code().value())
                .param("hash", staffKeyHash)
                .param("status", queue.status().name())
                .param("sequence", queue.sequence())
                .param("zone", queue.timeZone().getId())
                .update();
    }

    @Override
    public Optional<Queue> findByCode(QueueCode code) {
        return jdbc.sql("select * from queue where public_code = :code")
                .param("code", code.value())
                .query(JdbcQueueStore::map)
                .optional();
    }

    @Override
    public boolean staffKeyMatches(QueueCode code, byte[] staffKeyHash) {
        return jdbc.sql("select count(*) from queue where public_code = :code and staff_key_hash = :hash")
                .param("code", code.value())
                .param("hash", staffKeyHash)
                .query(Integer.class)
                .single() == 1;
    }

    @Override
    public long nextSequence(UUID queueId) {
        return jdbc.sql("update queue set sequence = sequence + 1 where id = :id returning sequence")
                .param("id", queueId)
                .query(Long.class)
                .single();
    }

    @Override
    public void updateStatus(UUID queueId, QueueStatus status) {
        jdbc.sql("update queue set status = :status where id = :id")
                .param("status", status.name())
                .param("id", queueId)
                .update();
    }

    @Override
    public UUID findOrganization(UUID queueId) {
        return jdbc.sql("select organization_id from queue where id = :id").param("id", queueId).query(UUID.class).single();
    }

    private static Queue map(ResultSet rs, int row) throws SQLException {
        return new Queue(
                rs.getObject("id", UUID.class),
                rs.getObject("organization_id", UUID.class),
                rs.getString("name"),
                rs.getString("prefix").charAt(0),
                new QueueCode(rs.getString("public_code")),
                QueueStatus.valueOf(rs.getString("status")),
                rs.getLong("sequence"),
                ZoneId.of(rs.getString("time_zone")));
    }
}
