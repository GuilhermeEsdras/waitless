package tech.esdras.waitless.queueing.application;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * Who is asking to run a queue: the holder of its staff link, a signed-in account, or a
 * configured superadmin. A staff command goes through when any of those is allowed.
 */
public record Staff(@Nullable String staffKey, @Nullable UUID accountId, boolean superadmin) {

    public Staff(@Nullable String staffKey, @Nullable UUID accountId) {
        this(staffKey, accountId, false);
    }

    public static Staff withKey(String staffKey) {
        return new Staff(staffKey, null, false);
    }

    public static Staff account(UUID accountId) {
        return new Staff(null, accountId, false);
    }

    boolean hasKey() {
        return staffKey != null && !staffKey.isBlank();
    }
}
