package tech.esdras.waitless.organizations.application;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.domain.Invite;
import tech.esdras.waitless.organizations.domain.Member;

/** Members and invites of an organization. */
public interface TeamStore {

    List<Member> members(UUID organizationId);

    /** Adds the member, or keeps an existing membership as it is. Returns true if it was added. */
    boolean addMember(UUID organizationId, UUID accountId, Role role);

    void changeRole(UUID organizationId, UUID accountId, Role role);

    void removeMember(UUID organizationId, UUID accountId);

    /** Locks the organization's owners until commit, so two owners cannot remove each other at once. */
    int lockOwners(UUID organizationId);

    void insertInvite(Invite invite, byte[] tokenHash);

    List<Invite> pendingInvites(UUID organizationId, Instant now);

    Optional<Invite> findInvite(UUID id);

    /** The invite behind a link's secret, locked until commit so it is accepted once. */
    Optional<Invite> lockInviteByToken(byte[] tokenHash);

    Optional<Invite> findInviteByToken(byte[] tokenHash);

    void markAccepted(UUID inviteId, Instant at);

    void revoke(UUID inviteId, Instant at);

    /** Revokes any pending invite for this email, so only the newest link works. */
    void revokePendingFor(UUID organizationId, String email, Instant at);
}
