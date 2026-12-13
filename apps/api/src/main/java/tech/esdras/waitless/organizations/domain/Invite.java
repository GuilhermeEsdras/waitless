package tech.esdras.waitless.organizations.domain;

import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.organizations.Role;

/** An invitation to join an organization with a role. Its link works once, until it expires or is revoked. */
public record Invite(
        UUID id,
        UUID organizationId,
        String email,
        Role role,
        @Nullable UUID invitedBy,
        Instant createdAt,
        Instant expiresAt,
        @Nullable Instant acceptedAt,
        @Nullable Instant revokedAt) {

    public boolean pending(Instant now) {
        return acceptedAt == null && revokedAt == null && now.isBefore(expiresAt);
    }
}
