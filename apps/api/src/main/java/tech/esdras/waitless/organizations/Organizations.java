package tech.esdras.waitless.organizations;

import java.util.UUID;

/** The organizations module's public API. Accounts and members arrive with sign-in (Phase 3). */
public interface Organizations {

    /** Creates an organization for a queue made before sign-in exists, and returns its id. */
    UUID createGuest(String name);
}
