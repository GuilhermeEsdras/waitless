package tech.esdras.waitless.organizations;

/**
 * What a member may do in an organization. Roles cover the whole organization, every location
 * included: a small business rarely needs more, and it keeps "who can do what" easy to explain.
 */
public enum Role {
    /** Everything, including the team and who else is an owner. */
    OWNER,
    /** Places, queues, posters and TVs, and bringing in staff. */
    MANAGER,
    /** Runs the queues: call, serve, walk-ins, pause, close, pair a TV. */
    STAFF;

    public boolean canRunQueues() {
        return true;
    }

    public boolean canManagePlaces() {
        return this != STAFF;
    }

    public boolean canManageTeam() {
        return this != STAFF;
    }

    /** Owners grant any role; managers bring in staff only. */
    public boolean canGrant(Role role) {
        return this == OWNER || (this == MANAGER && role == STAFF);
    }
}
