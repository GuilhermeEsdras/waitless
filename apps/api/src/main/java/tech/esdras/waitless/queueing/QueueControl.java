package tech.esdras.waitless.queueing;

/** Superadmin cross-organization queue status control without touching internal queueing packages. */
public interface QueueControl {

    void changeStatus(String code, String status);

    void archive(String code);
}
