package tech.esdras.waitless.organizations.application;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.organizations.Organizations;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.domain.Location;
import tech.esdras.waitless.organizations.domain.Membership;
import tech.esdras.waitless.organizations.domain.Organization;
import tech.esdras.waitless.organizations.domain.OrganizationPolicy;

/**
 * Setting up a business: the organization, its locations, and who may change them. Someone who is
 * not a member gets "not found", never "forbidden", so nobody learns which organizations exist.
 */
public final class Places implements Organizations {

    /** More than this many organizations for one account is a mistake or abuse, not a business. */
    public static final int MAX_MEMBERSHIPS = 20;

    public static final int MAX_LOCATIONS = 50;

    private final OrganizationStore store;

    public Places(OrganizationStore store) {
        this.store = store;
    }

    public record Detail(Organization organization, Role role, List<Location> locations) {}

    /** Onboarding: the business, its first location and the signed-in account as owner. */
    public Detail create(
            UUID accountId,
            String rawName,
            @Nullable String rawLocationName,
            @Nullable String rawTimeZone,
            @Nullable String rawLanguage) {
        var name = OrganizationPolicy.name(rawName);
        // Most small businesses have one place, so it is named after the business until they say otherwise.
        var locationName =
                rawLocationName == null || rawLocationName.isBlank() ? name : OrganizationPolicy.name(rawLocationName);
        var zone = OrganizationPolicy.timeZone(rawTimeZone);
        var language = OrganizationPolicy.language(rawLanguage);
        if (store.memberships(accountId).size() >= MAX_MEMBERSHIPS) {
            throw new DomainException(
                    ErrorCode.INVALID_INPUT, "An account can belong to at most " + MAX_MEMBERSHIPS + " organizations");
        }
        var organization = new Organization(UUID.randomUUID(), name);
        var location = new Location(UUID.randomUUID(), organization.id(), locationName, zone, language);
        store.insert(organization, location, accountId);
        return new Detail(organization, Role.OWNER, List.of(location));
    }

    public List<Membership> mine(UUID accountId) {
        return store.memberships(accountId);
    }

    public Detail detail(UUID accountId, UUID organizationId) {
        var role = member(accountId, organizationId);
        var organization = store.find(organizationId).orElseThrow(Places::organizationNotFound);
        return new Detail(organization, role, store.locations(organizationId));
    }

    public Detail rename(UUID accountId, UUID organizationId, String rawName) {
        requirePlaces(member(accountId, organizationId));
        store.rename(organizationId, OrganizationPolicy.name(rawName));
        return detail(accountId, organizationId);
    }

    public Location addLocation(
            UUID accountId,
            UUID organizationId,
            String rawName,
            @Nullable String rawTimeZone,
            @Nullable String rawLanguage) {
        requirePlaces(member(accountId, organizationId));
        if (store.locations(organizationId).size() >= MAX_LOCATIONS) {
            throw new DomainException(
                    ErrorCode.INVALID_INPUT, "An organization can have at most " + MAX_LOCATIONS + " locations");
        }
        var location = new Location(
                UUID.randomUUID(),
                organizationId,
                OrganizationPolicy.name(rawName),
                OrganizationPolicy.timeZone(rawTimeZone),
                OrganizationPolicy.language(rawLanguage));
        store.insertLocation(location);
        return location;
    }

    /** Renames a location or changes its language. Its time zone applies to queues created after the change. */
    public Location updateLocation(
            UUID accountId,
            UUID locationId,
            @Nullable String rawName,
            @Nullable String rawTimeZone,
            @Nullable String rawLanguage) {
        var location = store.findLocation(locationId).orElseThrow(Places::locationNotFound);
        requirePlaces(store.roleOf(location.organizationId(), accountId).orElseThrow(Places::locationNotFound));
        var updated = new Location(
                location.id(),
                location.organizationId(),
                rawName == null ? location.name() : OrganizationPolicy.name(rawName),
                rawTimeZone == null ? location.timeZone() : OrganizationPolicy.timeZone(rawTimeZone),
                rawLanguage == null ? location.language() : OrganizationPolicy.language(rawLanguage));
        store.updateLocation(updated);
        return updated;
    }

    // The public API for other modules

    @Override
    public UUID createGuest(String name) {
        var organization = new Organization(UUID.randomUUID(), name);
        store.insertGuest(organization);
        return organization.id();
    }

    @Override
    public Optional<Role> roleOf(UUID organizationId, UUID accountId) {
        return store.roleOf(organizationId, accountId);
    }

    @Override
    public boolean isGuest(UUID organizationId) {
        return !store.hasMembers(organizationId);
    }

    @Override
    public void deleteGuest(UUID organizationId) {
        store.deleteIfGuest(organizationId);
    }

    @Override
    public Optional<Place> location(UUID locationId) {
        return store.findLocation(locationId)
                .flatMap(location -> store.find(location.organizationId())
                        .map(organization -> new Place(
                                location.id(),
                                organization.id(),
                                organization.name(),
                                location.name(),
                                location.timeZone(),
                                location.language())));
    }

    private Role member(UUID accountId, UUID organizationId) {
        return store.roleOf(organizationId, accountId).orElseThrow(Places::organizationNotFound);
    }

    private static void requirePlaces(Role role) {
        if (!role.canManagePlaces()) {
            throw new DomainException(ErrorCode.ROLE_FORBIDDEN, "Only owners and managers can change places");
        }
    }

    private static DomainException organizationNotFound() {
        return new DomainException(ErrorCode.ORGANIZATION_NOT_FOUND, "Organization not found");
    }

    private static DomainException locationNotFound() {
        return new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found");
    }
}
