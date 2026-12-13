package tech.esdras.waitless.queueing.adapter.jdbc;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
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
    public void insert(Queue queue, byte @Nullable [] staffKeyHash) {
        jdbc.sql("""
                insert into queue (id, organization_id, location_id, name, prefix, public_code, staff_key_hash, status, sequence, time_zone)
                values (:id, :org, :location, :name, :prefix, :code, :hash, :status, :sequence, :zone)
                """)
                .param("id", queue.id())
                .param("org", queue.organizationId())
                .param("location", queue.locationId())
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
        return jdbc.sql("select * from queue where public_code = :code and archived_at is null")
                .param("code", code.value())
                .query(JdbcQueueStore::map)
                .optional();
    }

    @Override
    public boolean staffKeyMatches(QueueCode code, byte[] staffKeyHash) {
        return jdbc.sql(
                                "select count(*) from queue where public_code = :code and staff_key_hash = :hash and archived_at is null")
                        .param("code", code.value())
                        .param("hash", staffKeyHash)
                        .query(Integer.class)
                        .single()
                == 1;
    }

    @Override
    public boolean hasStaffKey(UUID queueId) {
        return jdbc.sql("select staff_key_hash is not null from queue where id = :id")
                .param("id", queueId)
                .query(Boolean.class)
                .single();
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
        return jdbc.sql("select organization_id from queue where id = :id")
                .param("id", queueId)
                .query(UUID.class)
                .single();
    }

    @Override
    public void rename(UUID queueId, String name) {
        jdbc.sql("update queue set name = :name where id = :id")
                .param("name", name)
                .param("id", queueId)
                .update();
    }

    @Override
    public void archive(UUID queueId) {
        jdbc.sql("update queue set archived_at = now(), staff_key_hash = null where id = :id")
                .param("id", queueId)
                .update();
    }

    @Override
    public void moveTo(UUID queueId, UUID organizationId, UUID locationId) {
        jdbc.sql("update queue set organization_id = :org, location_id = :location where id = :id")
                .param("org", organizationId)
                .param("location", locationId)
                .param("id", queueId)
                .update();
        jdbc.sql("update ticket set organization_id = :org where queue_id = :id")
                .param("org", organizationId)
                .param("id", queueId)
                .update();
    }

    @Override
    public int countInOrganization(UUID organizationId) {
        return jdbc.sql("select count(*) from queue where organization_id = :org and archived_at is null")
                .param("org", organizationId)
                .query(Integer.class)
                .single();
    }

    @Override
    public List<Character> prefixesAt(UUID locationId) {
        return jdbc.sql("select prefix from queue where location_id = :location and archived_at is null")
                .param("location", locationId)
                .query((rs, i) -> rs.getString(1).charAt(0))
                .list();
    }

    @Override
    public void replaceDesks(UUID queueId, List<String> desks) {
        jdbc.sql("delete from queue_desk where queue_id = :id")
                .param("id", queueId)
                .update();
        for (int i = 0; i < desks.size(); i++) {
            jdbc.sql("insert into queue_desk (queue_id, position, name) values (:id, :pos, :name)")
                    .param("id", queueId)
                    .param("pos", i)
                    .param("name", desks.get(i))
                    .update();
        }
    }

    private static Queue map(ResultSet rs, int row) throws SQLException {
        return new Queue(
                rs.getObject("id", UUID.class),
                rs.getObject("organization_id", UUID.class),
                rs.getObject("location_id", UUID.class),
                rs.getString("name"),
                rs.getString("prefix").charAt(0),
                new QueueCode(rs.getString("public_code")),
                QueueStatus.valueOf(rs.getString("status")),
                rs.getLong("sequence"),
                ZoneId.of(rs.getString("time_zone")));
    }
}
