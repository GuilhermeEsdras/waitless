package tech.esdras.waitless.insights;

import java.util.UUID;
import java.util.function.BiConsumer;
import org.apache.kafka.common.serialization.Serde;
import org.apache.kafka.common.serialization.Serdes;
import org.apache.kafka.streams.StreamsBuilder;
import org.apache.kafka.streams.kstream.Consumed;
import org.apache.kafka.streams.kstream.Produced;
import org.apache.kafka.streams.processor.api.Processor;
import org.apache.kafka.streams.processor.api.ProcessorContext;
import org.apache.kafka.streams.processor.api.Record;
import org.apache.kafka.streams.state.KeyValueStore;
import org.apache.kafka.streams.state.Stores;
import tech.esdras.waitless.contracts.events.v1.QueueEvent;
import tech.esdras.waitless.contracts.events.v1.QueueStats;

/**
 * Stateful Kafka Streams topology consuming {@code waitless.queue.events.v1} and publishing
 * rolling service-time estimates to {@code waitless.queue.stats.v1}.
 *
 * <p>Uses an in-memory store with changelogging disabled so it adds zero RocksDB native memory
 * overhead and zero extra broker topics.
 */
final class QueueInsightsTopology {

    static final String INPUT_TOPIC = "waitless.queue.events.v1";
    static final String OUTPUT_TOPIC = "waitless.queue.stats.v1";
    static final String STORE_NAME = "queue-service-times";

    private QueueInsightsTopology() {}

    static void build(StreamsBuilder builder,
                      Serde<QueueEvent> eventSerde,
                      Serde<QueueStats> statsSerde,
                      BiConsumer<UUID, Integer> onStats) {
        builder.addStateStore(
                Stores.keyValueStoreBuilder(
                        Stores.inMemoryKeyValueStore(STORE_NAME),
                        Serdes.String(),
                        ServiceTimeTracker.serde())
                        .withLoggingDisabled());

        builder.stream(INPUT_TOPIC, Consumed.with(Serdes.String(), eventSerde))
                .process(() -> new ServiceTimeProcessor(onStats), STORE_NAME)
                .to(OUTPUT_TOPIC, Produced.with(Serdes.String(), statsSerde));
    }

    private static final class ServiceTimeProcessor implements Processor<String, QueueEvent, String, QueueStats> {

        private final BiConsumer<UUID, Integer> onStats;
        private ProcessorContext<String, QueueStats> context;
        private KeyValueStore<String, ServiceTimeTracker> store;

        ServiceTimeProcessor(BiConsumer<UUID, Integer> onStats) {
            this.onStats = onStats;
        }

        @Override
        public void init(ProcessorContext<String, QueueStats> context) {
            this.context = context;
            this.store = context.getStateStore(STORE_NAME);
        }

        @Override
        public void process(Record<String, QueueEvent> record) {
            String key = record.key();
            QueueEvent event = record.value();
            if (key == null || event == null) {
                return;
            }
            ServiceTimeTracker tracker = store.get(key);
            if (tracker == null) {
                tracker = new ServiceTimeTracker();
            }
            var stats = tracker.apply(event);
            store.put(key, tracker);
            stats.ifPresent(value -> {
                onStats.accept(value.getQueueId(), value.getAverageServiceSeconds());
                context.forward(record.withValue(value));
            });
        }
    }
}
