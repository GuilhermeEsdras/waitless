package tech.esdras.waitless.organizations;

import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

/** The organizations module's public API, used by queueing to check who may run a queue. */
public interface Organizations {

    /** Creates an organization with no members for a queue made before anyone signed in. */
    UUID createGuest(String name);

    /** The account's role in this organization, if it is a member. */
    Optional<Role> roleOf(UUID organizationId, UUID accountId);

    /** True when nobody belongs to the organization yet: its queue can be claimed with the staff key. */
    boolean isGuest(UUID organizationId);

    /** Deletes a guest organization once its queue has moved to a real one. Members keep it alive. */
    void deleteGuest(UUID organizationId);

    Optional<Place> location(UUID locationId);

    /** A location and the organization it belongs to, as queues need them. */
    record Place(
            UUID locationId,
            UUID organizationId,
            String organizationName,
            String locationName,
            ZoneId timeZone,
            String language) {

        /** What a customer reads on the poster: the business, and the location when it adds something. */
        public String displayName() {
            return locationName.equalsIgnoreCase(organizationName)
                    ? organizationName
                    : organizationName + " · " + locationName;
        }
    }
}
