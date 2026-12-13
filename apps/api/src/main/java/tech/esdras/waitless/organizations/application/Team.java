package tech.esdras.waitless.organizations.application;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.identity.Accounts;
import tech.esdras.waitless.identity.Accounts.AccountRef;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.domain.Invite;

/**
 * Who works at a business. Owners and managers invite people by email; the link in that email
 * works once, for seven days, and signs the person in as it adds them, since it proves they read
 * that inbox just as a sign-in link does. Owners grant any role, managers bring in staff only, and
 * an organization always keeps at least one owner.
 */
public final class Team {

    public static final Duration INVITE_LIFETIME = Duration.ofDays(7);
    public static final int MAX_PENDING_INVITES = 50;

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Base64.Encoder URL = Base64.getUrlEncoder().withoutPadding();

    private final OrganizationStore organizations;
    private final TeamStore team;
    private final Accounts accounts;
    private final InviteMailer mailer;
    private final UnitOfWork unitOfWork;
    private final String webUrl;
    private final Clock clock;

    public Team(
            OrganizationStore organizations,
            TeamStore team,
            Accounts accounts,
            InviteMailer mailer,
            UnitOfWork unitOfWork,
            String webUrl,
            Clock clock) {
        this.organizations = organizations;
        this.team = team;
        this.accounts = accounts;
        this.mailer = mailer;
        this.unitOfWork = unitOfWork;
        this.webUrl = webUrl.endsWith("/") ? webUrl.substring(0, webUrl.length() - 1) : webUrl;
        this.clock = clock;
    }

    public record MemberView(
            UUID accountId, String email, @Nullable String name, Role role, Instant since, boolean you) {}

    public record InviteView(UUID id, String email, Role role, Instant expiresAt) {}

    public record View(Role role, List<MemberView> members, List<InviteView> invites) {}

    public record Preview(
            String organizationName,
            String email,
            Role role,
            @Nullable String invitedBy) {}

    public record Accepted(UUID accountId, UUID organizationId) {}

    /** The team as the caller sees it. Every member sees who else works there; pending invites are for those who manage the team. */
    public View view(UUID accountId, UUID organizationId) {
        var role = member(accountId, organizationId);
        var members = team.members(organizationId);
        var refs = accounts.find(members.stream().map(m -> m.accountId()).toList()).stream()
                .collect(Collectors.toMap(AccountRef::id, Function.identity()));
        var views = members.stream()
                .filter(m -> refs.containsKey(m.accountId()))
                .map(m -> {
                    var ref = refs.get(m.accountId());
                    return new MemberView(
                            m.accountId(),
                            ref.email(),
                            ref.name(),
                            m.role(),
                            m.since(),
                            m.accountId().equals(accountId));
                })
                .sorted(Comparator.comparing(MemberView::role).thenComparing(MemberView::since))
                .toList();
        var invites = role.canManageTeam()
                ? team.pendingInvites(organizationId, clock.instant()).stream()
                        .map(i -> new InviteView(i.id(), i.email(), i.role(), i.expiresAt()))
                        .toList()
                : List.<InviteView>of();
        return new View(role, views, invites);
    }

    /** Emails an invite. Inviting the same address again replaces the earlier link. */
    public InviteView invite(
            UUID accountId, UUID organizationId, String rawEmail, Role role, @Nullable String language) {
        var inviterRole = member(accountId, organizationId);
        requireGrant(inviterRole, role);
        var email = accounts.normalizeEmail(rawEmail);
        var organization = organizations.find(organizationId).orElseThrow(Team::organizationNotFound);
        var alreadyIn = accounts
                .find(team.members(organizationId).stream()
                        .map(m -> m.accountId())
                        .toList())
                .stream()
                .anyMatch(ref -> ref.email().equals(email));
        if (alreadyIn) {
            throw new DomainException(ErrorCode.ALREADY_MEMBER, "This person is already on the team");
        }
        var now = clock.instant();
        var secret = randomSecret();
        var invite = new Invite(
                UUID.randomUUID(), organizationId, email, role, accountId, now, now.plus(INVITE_LIFETIME), null, null);
        unitOfWork.inTransaction(() -> {
            team.revokePendingFor(organizationId, email, now);
            if (team.pendingInvites(organizationId, now).size() >= MAX_PENDING_INVITES) {
                throw new DomainException(
                        ErrorCode.INVALID_INPUT, "At most " + MAX_PENDING_INVITES + " invites can wait at once");
            }
            team.insertInvite(invite, hash(secret));
            return null;
        });
        var inviter = accounts.find(List.of(accountId)).stream()
                .findFirst()
                .map(ref -> ref.name() == null ? ref.email() : ref.name())
                .orElse("");
        // The secret travels in the URL fragment, which browsers never send to the web server.
        mailer.sendInvite(
                email,
                webUrl + "/invite#token=" + secret,
                organization.name(),
                inviter,
                role,
                language == null ? "en" : language);
        return new InviteView(invite.id(), email, role, invite.expiresAt());
    }

    public void revoke(UUID accountId, UUID inviteId) {
        var invite = team.findInvite(inviteId).orElseThrow(Team::inviteNotFound);
        var role = organizations.roleOf(invite.organizationId(), accountId).orElseThrow(Team::inviteNotFound);
        requireGrant(role, invite.role());
        team.revoke(inviteId, clock.instant());
    }

    /** Only owners change roles, and an organization never loses its last owner. */
    public void changeRole(UUID accountId, UUID organizationId, UUID memberId, Role role) {
        var callerRole = member(accountId, organizationId);
        if (callerRole != Role.OWNER) {
            throw new DomainException(ErrorCode.ROLE_FORBIDDEN, "Only owners change roles");
        }
        unitOfWork.inTransaction(() -> {
            var current = organizations.roleOf(organizationId, memberId).orElseThrow(Team::memberNotFound);
            if (current == Role.OWNER && role != Role.OWNER && team.lockOwners(organizationId) <= 1) {
                throw new DomainException(ErrorCode.LAST_OWNER, "A business needs at least one owner");
            }
            team.changeRole(organizationId, memberId, role);
            return null;
        });
    }

    /**
     * Takes someone off the team; their session stops opening its queues at once. Anyone may leave,
     * owners remove anyone, managers remove staff, and the last owner stays.
     */
    public void remove(UUID accountId, UUID organizationId, UUID memberId) {
        var callerRole = member(accountId, organizationId);
        unitOfWork.inTransaction(() -> {
            var target = organizations.roleOf(organizationId, memberId).orElseThrow(Team::memberNotFound);
            if (!memberId.equals(accountId)) {
                requireGrant(callerRole, target);
            }
            if (target == Role.OWNER && team.lockOwners(organizationId) <= 1) {
                throw new DomainException(ErrorCode.LAST_OWNER, "A business needs at least one owner");
            }
            team.removeMember(organizationId, memberId);
            return null;
        });
    }

    /** What the invite page shows before anyone taps "Join". Reading it changes nothing. */
    public Preview preview(String secret) {
        var invite = team.findInviteByToken(hash(requireSecret(secret)))
                .filter(i -> i.pending(clock.instant()))
                .orElseThrow(Team::inviteInvalid);
        var organization = organizations.find(invite.organizationId()).orElseThrow(Team::inviteInvalid);
        var inviter = invite.invitedBy() == null
                ? null
                : accounts.find(List.of(invite.invitedBy())).stream()
                        .findFirst()
                        .map(ref -> ref.name() == null ? ref.email() : ref.name())
                        .orElse(null);
        return new Preview(organization.name(), invite.email(), invite.role(), inviter);
    }

    /** Uses the invite once: the account for its email (created if new) joins with the invite's role. */
    public Accepted accept(String secret) {
        var hash = hash(requireSecret(secret));
        return unitOfWork.inTransaction(() -> {
            var invite = team.lockInviteByToken(hash)
                    .filter(i -> i.pending(clock.instant()))
                    .orElseThrow(Team::inviteInvalid);
            var account = accounts.ensure(invite.email());
            team.addMember(invite.organizationId(), account.id(), invite.role());
            team.markAccepted(invite.id(), clock.instant());
            return new Accepted(account.id(), invite.organizationId());
        });
    }

    private Role member(UUID accountId, UUID organizationId) {
        return organizations.roleOf(organizationId, accountId).orElseThrow(Team::organizationNotFound);
    }

    private static void requireGrant(Role caller, Role target) {
        if (!caller.canManageTeam() || !caller.canGrant(target)) {
            throw new DomainException(ErrorCode.ROLE_FORBIDDEN, caller + " cannot manage " + target);
        }
    }

    private static String requireSecret(String secret) {
        if (secret == null || secret.isBlank() || secret.length() > 100) {
            throw inviteInvalid();
        }
        return secret;
    }

    private static String randomSecret() {
        var bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return URL.encodeToString(bytes);
    }

    private static byte[] hash(String secret) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static DomainException organizationNotFound() {
        return new DomainException(ErrorCode.ORGANIZATION_NOT_FOUND, "Organization not found");
    }

    private static DomainException memberNotFound() {
        return new DomainException(ErrorCode.MEMBER_NOT_FOUND, "Member not found");
    }

    private static DomainException inviteNotFound() {
        return new DomainException(ErrorCode.INVITE_INVALID, "Invite not found");
    }

    private static DomainException inviteInvalid() {
        return new DomainException(ErrorCode.INVITE_INVALID, "This invite is invalid, used, revoked or expired");
    }
}
