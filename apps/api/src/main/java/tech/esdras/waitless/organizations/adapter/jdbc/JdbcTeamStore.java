package tech.esdras.waitless.organizations.adapter.jdbc;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.application.TeamStore;
import tech.esdras.waitless.organizations.domain.Invite;
import tech.esdras.waitless.organizations.domain.Member;

@Repository
class JdbcTeamStore implements TeamStore {

    private final JdbcClient jdbc;

    JdbcTeamStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Member> members(UUID organizationId) {
        return jdbc.sql("select account_id, role, created_at from membership where organization_id = :org")
                .param("org", organizationId)
                .query((rs, i) -> new Member(
                        rs.getObject(1, UUID.class),
                        Role.valueOf(rs.getString(2)),
                        rs.getTimestamp(3).toInstant()))
                .list();
    }

    @Override
    public boolean addMember(UUID organizationId, UUID accountId, Role role) {
        return jdbc.sql("""
                insert into membership (organization_id, account_id, role) values (:org, :account, :role)
                on conflict (organization_id, account_id) do nothing
                """)
                        .param("org", organizationId)
                        .param("account", accountId)
                        .param("role", role.name())
                        .update()
                == 1;
    }

    @Override
    public void changeRole(UUID organizationId, UUID accountId, Role role) {
        jdbc.sql("update membership set role = :role where organization_id = :org and account_id = :account")
                .param("role", role.name())
                .param("org", organizationId)
                .param("account", accountId)
                .update();
    }

    @Override
    public void removeMember(UUID organizationId, UUID accountId) {
        jdbc.sql("delete from membership where organization_id = :org and account_id = :account")
                .param("org", organizationId)
                .param("account", accountId)
                .update();
    }

    @Override
    public int lockOwners(UUID organizationId) {
        return jdbc.sql("select account_id from membership where organization_id = :org and role = 'OWNER' for update")
                .param("org", organizationId)
                .query(UUID.class)
                .list()
                .size();
    }

    @Override
    public void insertInvite(Invite invite, byte[] tokenHash) {
        jdbc.sql("""
                insert into invite (id, organization_id, email, role, token_hash, invited_by, created_at, expires_at)
                values (:id, :org, :email, :role, :hash, :by, :created, :expires)
                """)
                .param("id", invite.id())
                .param("org", invite.organizationId())
                .param("email", invite.email())
                .param("role", invite.role().name())
                .param("hash", tokenHash)
                .param("by", invite.invitedBy())
                .param("created", Timestamp.from(invite.createdAt()))
                .param("expires", Timestamp.from(invite.expiresAt()))
                .update();
    }

    @Override
    public List<Invite> pendingInvites(UUID organizationId, Instant now) {
        return jdbc.sql("""
                select * from invite where organization_id = :org and accepted_at is null and revoked_at is null and expires_at > :now
                order by created_at
                """)
                .param("org", organizationId)
                .param("now", Timestamp.from(now))
                .query(JdbcTeamStore::invite)
                .list();
    }

    @Override
    public Optional<Invite> findInvite(UUID id) {
        return jdbc.sql("select * from invite where id = :id")
                .param("id", id)
                .query(JdbcTeamStore::invite)
                .optional();
    }

    @Override
    public Optional<Invite> lockInviteByToken(byte[] tokenHash) {
        return jdbc.sql("select * from invite where token_hash = :hash for update")
                .param("hash", tokenHash)
                .query(JdbcTeamStore::invite)
                .optional();
    }

    @Override
    public Optional<Invite> findInviteByToken(byte[] tokenHash) {
        return jdbc.sql("select * from invite where token_hash = :hash")
                .param("hash", tokenHash)
                .query(JdbcTeamStore::invite)
                .optional();
    }

    @Override
    public void markAccepted(UUID inviteId, Instant at) {
        jdbc.sql("update invite set accepted_at = :at where id = :id")
                .param("at", Timestamp.from(at))
                .param("id", inviteId)
                .update();
    }

    @Override
    public void revoke(UUID inviteId, Instant at) {
        jdbc.sql("update invite set revoked_at = :at where id = :id and accepted_at is null and revoked_at is null")
                .param("at", Timestamp.from(at))
                .param("id", inviteId)
                .update();
    }

    @Override
    public void revokePendingFor(UUID organizationId, String email, Instant at) {
        jdbc.sql("""
                update invite set revoked_at = :at
                where organization_id = :org and email = :email and accepted_at is null and revoked_at is null
                """)
                .param("at", Timestamp.from(at))
                .param("org", organizationId)
                .param("email", email)
                .update();
    }

    private static Invite invite(ResultSet rs, int row) throws SQLException {
        return new Invite(
                rs.getObject("id", UUID.class),
                rs.getObject("organization_id", UUID.class),
                rs.getString("email"),
                Role.valueOf(rs.getString("role")),
                rs.getObject("invited_by", UUID.class),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("expires_at").toInstant(),
                instant(rs.getTimestamp("accepted_at")),
                instant(rs.getTimestamp("revoked_at")));
    }

    private static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }
}
