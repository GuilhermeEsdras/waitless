package tech.esdras.waitless.organizations.application;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.domain.Location;
import tech.esdras.waitless.organizations.domain.Membership;
import tech.esdras.waitless.organizations.domain.Organization;

/** Organizations, their members and their locations. */
public interface OrganizationStore {

    void insertGuest(Organization organization);

    /** The organization, its first location and its owner, all or nothing. */
    void insert(Organization organization, Location firstLocation, UUID ownerAccountId);

    Optional<Organization> find(UUID id);

    void rename(UUID id, String name);

    boolean hasMembers(UUID organizationId);

    /** Deletes the organization only if it has no members and nothing else points at it. */
    void deleteIfGuest(UUID organizationId);

    Optional<Role> roleOf(UUID organizationId, UUID accountId);

    List<Membership> memberships(UUID accountId);

    void insertLocation(Location location);

    void updateLocation(Location location);

    Optional<Location> findLocation(UUID id);

    List<Location> locations(UUID organizationId);
}
