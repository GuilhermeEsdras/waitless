package tech.esdras.waitless.organizations.adapter.jdbc;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.application.OrganizationStore;
import tech.esdras.waitless.organizations.domain.Location;
import tech.esdras.waitless.organizations.domain.Membership;
import tech.esdras.waitless.organizations.domain.Organization;

@Repository
class JdbcOrganizationStore implements OrganizationStore {

    private final JdbcClient jdbc;

    JdbcOrganizationStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void insertGuest(Organization organization) {
        jdbc.sql("insert into organization (id, name) values (:id, :name)")
                .param("id", organization.id())
                .param("name", organization.name())
                .update();
    }

    @Override
    @Transactional
    public void insert(Organization organization, Location firstLocation, UUID ownerAccountId) {
        insertGuest(organization);
        jdbc.sql("insert into membership (organization_id, account_id, role) values (:org, :account, 'OWNER')")
                .param("org", organization.id())
                .param("account", ownerAccountId)
                .update();
        insertLocation(firstLocation);
    }

    @Override
    public Optional<Organization> find(UUID id) {
        return jdbc.sql("select id, name from organization where id = :id")
                .param("id", id)
                .query((rs, i) -> new Organization(rs.getObject(1, UUID.class), rs.getString(2)))
                .optional();
    }

    @Override
    public void rename(UUID id, String name) {
        jdbc.sql("update organization set name = :name where id = :id")
                .param("name", name)
                .param("id", id)
                .update();
    }

    @Override
    public boolean hasMembers(UUID organizationId) {
        return jdbc.sql("select exists (select 1 from membership where organization_id = :org)")
                .param("org", organizationId)
                .query(Boolean.class)
                .single();
    }

    @Override
    public void deleteIfGuest(UUID organizationId) {
        jdbc.sql("""
                delete from organization o where o.id = :org
                and not exists (select 1 from membership m where m.organization_id = o.id)
                and not exists (select 1 from location l where l.organization_id = o.id)
                """).param("org", organizationId).update();
    }

    @Override
    public Optional<Role> roleOf(UUID organizationId, UUID accountId) {
        return jdbc.sql("select role from membership where organization_id = :org and account_id = :account")
                .param("org", organizationId)
                .param("account", accountId)
                .query((rs, i) -> Role.valueOf(rs.getString(1)))
                .optional();
    }

    @Override
    public List<Membership> memberships(UUID accountId) {
        return jdbc.sql("""
                select o.id, o.name, m.role from membership m join organization o on o.id = m.organization_id
                where m.account_id = :account order by m.created_at, o.name
                """)
                .param("account", accountId)
                .query((rs, i) ->
                        new Membership(rs.getObject(1, UUID.class), rs.getString(2), Role.valueOf(rs.getString(3))))
                .list();
    }

    @Override
    public void insertLocation(Location location) {
        jdbc.sql("""
                insert into location (id, organization_id, name, time_zone, language)
                values (:id, :org, :name, :zone, :language)
                """)
                .param("id", location.id())
                .param("org", location.organizationId())
                .param("name", location.name())
                .param("zone", location.timeZone().getId())
                .param("language", location.language())
                .update();
    }

    @Override
    public void updateLocation(Location location) {
        jdbc.sql("update location set name = :name, time_zone = :zone, language = :language where id = :id")
                .param("name", location.name())
                .param("zone", location.timeZone().getId())
                .param("language", location.language())
                .param("id", location.id())
                .update();
    }

    @Override
    public Optional<Location> findLocation(UUID id) {
        return jdbc.sql("select * from location where id = :id")
                .param("id", id)
                .query(JdbcOrganizationStore::location)
                .optional();
    }

    @Override
    public List<Location> locations(UUID organizationId) {
        return jdbc.sql("select * from location where organization_id = :org order by created_at, name")
                .param("org", organizationId)
                .query(JdbcOrganizationStore::location)
                .list();
    }

    private static Location location(ResultSet rs, int row) throws SQLException {
        return new Location(
                rs.getObject("id", UUID.class),
                rs.getObject("organization_id", UUID.class),
                rs.getString("name"),
                ZoneId.of(rs.getString("time_zone")),
                rs.getString("language"));
    }
}
