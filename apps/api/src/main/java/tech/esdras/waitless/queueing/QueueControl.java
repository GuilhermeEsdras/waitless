package tech.esdras.waitless.queueing;

import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** Superadmin cross-organization queue governance without touching internal queueing packages. */
public interface QueueControl {

    record CreatedQueue(String code, String name, String prefix) {}

    void changeStatus(String code, String status);

    void archive(String code);

    CreatedQueue createAtLocation(UUID locationId, String rawName, @Nullable String rawPrefix);

    void update(String code, @Nullable String rawName, @Nullable List<String> rawDesks);
}
