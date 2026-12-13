package tech.esdras.waitless.insights;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import org.apache.kafka.common.serialization.Deserializer;
import org.apache.kafka.common.serialization.Serde;
import org.apache.kafka.common.serialization.Serdes;
import org.apache.kafka.common.serialization.Serializer;
import tech.esdras.waitless.contracts.events.v1.QueueClosed;
import tech.esdras.waitless.contracts.events.v1.QueueEvent;
import tech.esdras.waitless.contracts.events.v1.QueueStats;
import tech.esdras.waitless.contracts.events.v1.TicketCalled;
import tech.esdras.waitless.contracts.events.v1.TicketCancelled;
import tech.esdras.waitless.contracts.events.v1.TicketMarkedNoShow;
import tech.esdras.waitless.contracts.events.v1.TicketServed;

/**
 * Maintains per-queue service pace as an exponentially weighted moving average (EWMA) across
 * {@link TicketCalled} -> {@link TicketServed} transitions.
 */
final class ServiceTimeTracker {

    static final int MIN_SAMPLES = 3;
    static final double ALPHA = 0.3;
    static final long MAX_DURATION_SECONDS = 7_200L;
    static final int MAX_TRACKED_TICKETS = 128;

    private long lastSequence;
    private double ewmaSeconds;
    private int sampleCount;
    private final LinkedHashMap<String, Long> calledAtMillis;

    ServiceTimeTracker() {
        this(0L, 0.0, 0, new LinkedHashMap<>());
    }

    private ServiceTimeTracker(
            long lastSequence, double ewmaSeconds, int sampleCount, LinkedHashMap<String, Long> calledAtMillis) {
        this.lastSequence = lastSequence;
        this.ewmaSeconds = ewmaSeconds;
        this.sampleCount = sampleCount;
        this.calledAtMillis = calledAtMillis;
    }

    Optional<QueueStats> apply(QueueEvent event) {
        if (event.getSequence() <= lastSequence) {
            return Optional.empty();
        }
        lastSequence = event.getSequence();
        long occurredAtMillis = event.getOccurredAt().toEpochMilli();
        Object payload = event.getPayload();

        if (payload instanceof TicketCalled called) {
            trackCall(called.getNumber(), occurredAtMillis);
            return Optional.empty();
        }
        if (payload instanceof TicketServed served) {
            Long calledAt = calledAtMillis.remove(served.getNumber());
            if (calledAt == null) {
                return Optional.empty();
            }
            double elapsedSeconds = Math.max(1.0, (occurredAtMillis - calledAt) / 1000.0);
            if (elapsedSeconds > MAX_DURATION_SECONDS) {
                return Optional.empty();
            }
            ewmaSeconds = sampleCount == 0 ? elapsedSeconds : (ALPHA * elapsedSeconds) + ((1.0 - ALPHA) * ewmaSeconds);
            sampleCount++;
            if (sampleCount < MIN_SAMPLES) {
                return Optional.empty();
            }
            int averageSeconds = Math.max(1, (int) Math.round(ewmaSeconds));
            return Optional.of(QueueStats.newBuilder()
                    .setQueueId(event.getQueueId())
                    .setOrganizationId(event.getOrganizationId())
                    .setAverageServiceSeconds(averageSeconds)
                    .setSampleCount(sampleCount)
                    .setUpdatedAt(event.getOccurredAt())
                    .build());
        }
        if (payload instanceof TicketMarkedNoShow noShow) {
            calledAtMillis.remove(noShow.getNumber());
            return Optional.empty();
        }
        if (payload instanceof TicketCancelled cancelled) {
            calledAtMillis.remove(cancelled.getNumber());
            return Optional.empty();
        }
        if (payload instanceof QueueClosed) {
            calledAtMillis.clear();
        }
        return Optional.empty();
    }

    private void trackCall(String number, long occurredAtMillis) {
        calledAtMillis.put(number, occurredAtMillis);
        while (calledAtMillis.size() > MAX_TRACKED_TICKETS) {
            var eldest = calledAtMillis.entrySet().iterator().next();
            calledAtMillis.remove(eldest.getKey());
        }
    }

    long lastSequence() {
        return lastSequence;
    }

    int sampleCount() {
        return sampleCount;
    }

    double ewmaSeconds() {
        return ewmaSeconds;
    }

    Map<String, Long> calledAtMillis() {
        return Map.copyOf(calledAtMillis);
    }

    static Serde<ServiceTimeTracker> serde() {
        Serializer<ServiceTimeTracker> serializer = (topic, value) -> {
            if (value == null) {
                return null;
            }
            try (var out = new ByteArrayOutputStream();
                    var data = new DataOutputStream(out)) {
                data.writeLong(value.lastSequence);
                data.writeDouble(value.ewmaSeconds);
                data.writeInt(value.sampleCount);
                data.writeInt(value.calledAtMillis.size());
                for (var entry : value.calledAtMillis.entrySet()) {
                    data.writeUTF(entry.getKey());
                    data.writeLong(entry.getValue());
                }
                data.flush();
                return out.toByteArray();
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        };

        Deserializer<ServiceTimeTracker> deserializer = (topic, bytes) -> {
            if (bytes == null) {
                return null;
            }
            try (var data = new DataInputStream(new ByteArrayInputStream(bytes))) {
                long seq = data.readLong();
                double ewma = data.readDouble();
                int samples = data.readInt();
                int size = data.readInt();
                var map = new LinkedHashMap<String, Long>(size);
                for (int i = 0; i < size; i++) {
                    map.put(data.readUTF(), data.readLong());
                }
                return new ServiceTimeTracker(seq, ewma, samples, map);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        };

        return Serdes.serdeFrom(serializer, deserializer);
    }
}
