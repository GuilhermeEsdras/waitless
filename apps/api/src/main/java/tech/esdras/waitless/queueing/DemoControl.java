package tech.esdras.waitless.queueing;

/** Superadmin operational control over the public DEMO42 line. */
public interface DemoControl {

    record DemoStatus(
            boolean enabled,
            boolean botRunning,
            String code,
            String queueStatus,
            long waiting,
            long totalTickets,
            int autoResetThreshold) {}

    DemoStatus status();

    DemoStatus pause();

    DemoStatus resume();

    DemoStatus reset();
}
