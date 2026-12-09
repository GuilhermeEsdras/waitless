package tech.esdras.waitless.organizations.domain;

import java.time.Instant;
import java.util.UUID;
import tech.esdras.waitless.organizations.Role;

public record Member(UUID accountId, Role role, Instant since) {}
