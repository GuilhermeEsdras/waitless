package tech.esdras.waitless.organizations.domain;

import java.util.UUID;
import tech.esdras.waitless.organizations.Role;

/** One organization an account belongs to, and its role there. */
public record Membership(UUID organizationId, String organizationName, Role role) {}
