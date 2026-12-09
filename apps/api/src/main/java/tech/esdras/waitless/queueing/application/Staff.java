package tech.esdras.waitless.queueing.application;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * Who is asking to run a queue: the holder of its staff link, a signed-in account, or both. A staff
 * command goes through when either one is allowed.
 */
public record Staff(@Nullable String staffKey, @Nullable UUID accountId) {

    public static Staff withKey(String staffKey) {
        return new Staff(staffKey, null);
    }

    public static Staff account(UUID accountId) {
        return new Staff(null, accountId);
    }

    boolean hasKey() {
        return staffKey != null && !staffKey.isBlank();
    }
}
