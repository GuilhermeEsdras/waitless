package tech.esdras.waitless.queueing.application;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.organizations.Organizations;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.queueing.domain.Queue;
import tech.esdras.waitless.queueing.domain.QueueChange;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueuePolicy;
import tech.esdras.waitless.queueing.domain.QueueStatus;

/**
 * An owner's or manager's work on queues: create them at a location, rename, archive, and claim a
 * queue made at /new before signing in. Running the line stays in {@link QueueCommands}.
 */
public final class QueueAdmin {

    /** One letter per queue at a location keeps ticket numbers from two lines apart (A001, B001). */
    public static final int MAX_QUEUES_PER_LOCATION = 26;

    public static final int MAX_CLAIMABLE_CHECKS = 20;
    public static final int ACTIVITY_PAGE = 20;
    public static final int MAX_DAYS = 31;

    private final QueueStore queues;
    private final QueueReads reads;
    private final QueueChangePublisher publisher;
    private final Organizations organizations;
    private final UnitOfWork unitOfWork;
    private final Clock clock;

    public QueueAdmin(
            QueueStore queues,
            QueueReads reads,
            QueueChangePublisher publisher,
            Organizations organizations,
            UnitOfWork unitOfWork,
            Clock clock) {
        this.queues = queues;
        this.reads = reads;
        this.publisher = publisher;
        this.organizations = organizations;
        this.unitOfWork = unitOfWork;
        this.clock = clock;
    }

    public record Claimable(String code, String name) {}

    public List<QueueReads.QueueSummary> queues(UUID accountId, UUID organizationId) {
        requireMember(accountId, organizationId);
        return reads.inOrganization(organizationId);
    }

    /** A new queue at a location. It has no staff link: the owner's team signs in to run it. */
    public QueueReads.QueueSummary create(UUID accountId, UUID locationId, String rawName, @Nullable String rawPrefix) {
        var name = QueuePolicy.name(rawName);
        var place = organizations
                .location(locationId)
                .orElseThrow(() -> new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found"));
        requirePlaces(organizations
                .roleOf(place.organizationId(), accountId)
                .orElseThrow(() -> new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found")));
        return unitOfWork.inTransaction(() -> {
            var taken = queues.prefixesAt(locationId);
            if (taken.size() >= MAX_QUEUES_PER_LOCATION) {
                throw new DomainException(
                        ErrorCode.QUEUE_LIMIT_REACHED,
                        "A location can have at most " + MAX_QUEUES_PER_LOCATION + " queues");
            }
            var prefix = rawPrefix == null || rawPrefix.isBlank()
                    ? QueuePolicy.nextPrefix(taken)
                    : QueuePolicy.prefix(rawPrefix);
            var queue = new Queue(
                    UUID.randomUUID(),
                    place.organizationId(),
                    locationId,
                    name,
                    prefix,
                    QueueCode.random(),
                    QueueStatus.OPEN,
                    0,
                    place.timeZone());
            queues.insert(queue, null);
            publish(queue, QueueChange.Kind.QUEUE_OPENED);
            return reads.inOrganization(place.organizationId()).stream()
                    .filter(summary -> summary.code().equals(queue.code().value()))
                    .findFirst()
                    .orElseThrow();
        });
    }

    public void rename(UUID accountId, QueueCode code, String rawName) {
        update(accountId, code, rawName, null);
    }

    /** Updates the queue's name and/or its pre-registered desks. Null fields are left unchanged. */
    public void update(UUID accountId, QueueCode code, @Nullable String rawName, @Nullable List<String> rawDesks) {
        var name = rawName == null ? null : QueuePolicy.name(rawName);
        var desks = rawDesks == null ? null : QueuePolicy.desks(rawDesks);
        var queue = managed(accountId, code);
        unitOfWork.inTransaction(() -> {
            if (name != null) {
                queues.rename(queue.id(), name);
            }
            if (desks != null) {
                queues.replaceDesks(queue.id(), desks);
            }
            return null;
        });
    }

    /** Closed tickets, newest first, one page at a time. Any member may read them. */
    public List<QueueReads.ActivityItem> recentActivity(
            UUID accountId, UUID organizationId, QueueReads.ActivityFilter filter) {
        requireMember(accountId, organizationId);
        if (filter.status() != null && !filter.status().isClosed()) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Activity only lists closed tickets");
        }
        return reads.recentInOrganization(organizationId, filter, ACTIVITY_PAGE);
    }

    /** How the last days went: tickets, outcomes and average times. */
    public List<QueueReads.DaySummary> days(UUID accountId, UUID organizationId, int days) {
        requireMember(accountId, organizationId);
        if (days < 1 || days > MAX_DAYS) {
            throw new DomainException(ErrorCode.INVALID_INPUT, "Days must be between 1 and " + MAX_DAYS);
        }
        return reads.daysInOrganization(organizationId, days);
    }

    /**
     * Takes a queue off the dashboard for good. Its code stops working, so a customer holding an old
     * ticket sees it close instead of waiting forever.
     */
    public void archive(UUID accountId, QueueCode code) {
        var queue = managed(accountId, code);
        unitOfWork.inTransaction(() -> {
            if (queue.status() != QueueStatus.CLOSED) {
                queues.updateStatus(queue.id(), QueueStatus.CLOSED);
                publish(queue, QueueChange.Kind.QUEUE_CLOSED);
            }
            queues.archive(queue.id());
            return null;
        });
    }

    /**
     * Moves a queue made at /new into the caller's organization. The staff key proves the caller
     * made it (or was trusted with it); it keeps working afterwards, so phones already running the
     * line do not stop on a busy day. Tickets keep their numbers and links.
     */
    public QueueReads.QueueSummary claim(UUID accountId, QueueCode code, String staffKey, UUID locationId) {
        var place = organizations
                .location(locationId)
                .orElseThrow(() -> new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found"));
        requirePlaces(organizations
                .roleOf(place.organizationId(), accountId)
                .orElseThrow(() -> new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found")));
        return unitOfWork.inTransaction(() -> {
            var queue = queueWithKey(code, staffKey);
            if (!organizations.isGuest(queue.organizationId())) {
                throw new DomainException(ErrorCode.QUEUE_ALREADY_CLAIMED, "This queue already belongs to a business");
            }
            if (queues.prefixesAt(locationId).size() >= MAX_QUEUES_PER_LOCATION) {
                throw new DomainException(
                        ErrorCode.QUEUE_LIMIT_REACHED,
                        "A location can have at most " + MAX_QUEUES_PER_LOCATION + " queues");
            }
            queues.moveTo(queue.id(), place.organizationId(), locationId);
            if (queues.countInOrganization(queue.organizationId()) == 0) {
                organizations.deleteGuest(queue.organizationId());
            }
            return reads.inOrganization(place.organizationId()).stream()
                    .filter(summary -> summary.code().equals(code.value()))
                    .findFirst()
                    .orElseThrow();
        });
    }

    /**
     * Which of the queues whose staff keys this device holds can still be claimed. The dashboard
     * offers them after sign-in, so a queue made at /new is one tap away from the business.
     */
    public List<Claimable> claimable(Map<String, String> staffKeysByCode) {
        var found = new ArrayList<Claimable>();
        staffKeysByCode.entrySet().stream().limit(MAX_CLAIMABLE_CHECKS).forEach(entry -> {
            try {
                var queue = queueWithKey(QueueCode.parse(entry.getKey()), entry.getValue());
                if (organizations.isGuest(queue.organizationId())) {
                    found.add(new Claimable(queue.code().value(), queue.name()));
                }
            } catch (DomainException ignored) {
                // A stale or wrong key on the device is not an error worth showing.
            }
        });
        return found;
    }

    /** What the printed poster needs: the queue, the business it belongs to and the language it speaks. */
    public QueueReads.QueueCard card(QueueCode code) {
        var queue = queues.findByCode(code).orElseThrow(QueueAdmin::queueNotFound);
        var place = queue.locationId() == null
                ? null
                : organizations.location(queue.locationId()).orElse(null);
        return new QueueReads.QueueCard(
                queue.code().value(),
                queue.name(),
                queue.prefix() + "",
                place == null ? null : place.displayName(),
                place == null ? null : place.language());
    }

    private Queue managed(UUID accountId, QueueCode code) {
        var queue = queues.findByCode(code).orElseThrow(QueueAdmin::queueNotFound);
        requirePlaces(organizations.roleOf(queue.organizationId(), accountId).orElseThrow(QueueAdmin::queueNotFound));
        return queue;
    }

    private Queue queueWithKey(QueueCode code, String staffKey) {
        if (staffKey == null || staffKey.isBlank() || !queues.staffKeyMatches(code, Tokens.hash(staffKey.strip()))) {
            throw new DomainException(ErrorCode.STAFF_KEY_INVALID, "Staff key is missing or wrong");
        }
        return queues.findByCode(code).orElseThrow(QueueAdmin::queueNotFound);
    }

    private void publish(Queue queue, QueueChange.Kind kind) {
        var sequence = queues.nextSequence(queue.id());
        publisher.publish(new QueueChange(
                UUID.randomUUID(), queue.id(), queue.organizationId(), sequence, clock.instant(), kind, null, null));
    }

    private void requireMember(UUID accountId, UUID organizationId) {
        if (organizations.roleOf(organizationId, accountId).isEmpty()) {
            throw new DomainException(ErrorCode.ORGANIZATION_NOT_FOUND, "Organization not found");
        }
    }

    private static void requirePlaces(Role role) {
        if (!role.canManagePlaces()) {
            throw new DomainException(ErrorCode.ROLE_FORBIDDEN, "Only owners and managers can change queues");
        }
    }

    private static DomainException queueNotFound() {
        return new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code");
    }
}
