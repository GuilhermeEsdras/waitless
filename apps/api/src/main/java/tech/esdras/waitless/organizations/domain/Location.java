package tech.esdras.waitless.organizations.domain;

import java.time.ZoneId;
import java.util.UUID;

/** A place where people wait. Its queues start a new day at midnight in its time zone. */
public record Location(UUID id, UUID organizationId, String name, ZoneId timeZone, String language) {}
