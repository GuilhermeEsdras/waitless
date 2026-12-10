package tech.esdras.waitless.identity.domain;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** A business user: an owner or a staff member. Customers never have one. */
public record Account(UUID id, Email email, @Nullable String name, boolean suspended) {

    public Account(UUID id, Email email, @Nullable String name) {
        this(id, email, name, false);
    }
}
