package tech.esdras.waitless.insights;

import static org.assertj.core.api.Assertions.assertThat;

import io.confluent.kafka.schemaregistry.client.MockSchemaRegistryClient;
import io.confluent.kafka.streams.serdes.avro.SpecificAvroSerde;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Properties;
import java.util.UUID;
import org.apache.kafka.common.serialization.Serdes;
import org.apache.kafka.streams.StreamsBuilder;
import org.apache.kafka.streams.StreamsConfig;
import org.apache.kafka.streams.TopologyTestDriver;
import org.junit.jupiter.api.Test;
import tech.esdras.waitless.contracts.events.v1.QueueEvent;
import tech.esdras.waitless.contracts.events.v1.QueueStats;
import tech.esdras.waitless.contracts.events.v1.TicketCalled;
import tech.esdras.waitless.contracts.events.v1.TicketMarkedNoShow;
import tech.esdras.waitless.contracts.events.v1.TicketServed;

class QueueInsightsTopologyTest {

    @Test
    void computesEwmaAfterThreeSamplesAndIgnoresDuplicatesAndOutliers() {
        var registry = new MockSchemaRegistryClient();
        var serdeConfig = Map.of("schema.registry.url", "mock://topology-test");
        var eventSerde = new SpecificAvroSerde<QueueEvent>(registry);
        eventSerde.configure(serdeConfig, false);
        var statsSerde = new SpecificAvroSerde<QueueStats>(registry);
        statsSerde.configure(serdeConfig, false);

        var liveAverages = new HashMap<UUID, Integer>();
        var builder = new StreamsBuilder();
        QueueInsightsTopology.build(builder, eventSerde, statsSerde, liveAverages::put);

        var props = new Properties();
        props.put(StreamsConfig.APPLICATION_ID_CONFIG, "insights-unit-test");
        props.put(StreamsConfig.BOOTSTRAP_SERVERS_CONFIG, "dummy:9092");

        UUID queueId = UUID.randomUUID();
        UUID orgId = UUID.randomUUID();
        Instant base = Instant.parse("2026-12-10T12:00:00Z");

        try (var driver = new TopologyTestDriver(builder.build(), props);
                var ignoredEvent = eventSerde;
                var ignoredStats = statsSerde) {
            var input = driver.createInputTopic(
                    QueueInsightsTopology.INPUT_TOPIC, Serdes.String().serializer(), eventSerde.serializer());
            var output = driver.createOutputTopic(
                    QueueInsightsTopology.OUTPUT_TOPIC, Serdes.String().deserializer(), statsSerde.deserializer());

            // Sample 1: 60s service time -> below MIN_SAMPLES (3), no stats emitted yet.
            input.pipeInput(queueId.toString(), event(queueId, orgId, 1, base, new TicketCalled("A001", "Desk 1")));
            input.pipeInput(
                    queueId.toString(), event(queueId, orgId, 2, base.plusSeconds(60), new TicketServed("A001")));
            assertThat(output.isEmpty()).isTrue();

            // Sample 2: 60s -> still below 3.
            input.pipeInput(
                    queueId.toString(),
                    event(queueId, orgId, 3, base.plusSeconds(100), new TicketCalled("A002", "Desk 1")));
            input.pipeInput(
                    queueId.toString(), event(queueId, orgId, 4, base.plusSeconds(160), new TicketServed("A002")));
            assertThat(output.isEmpty()).isTrue();

            // Sample 3: 120s -> EWMA = 0.3 * 120 + 0.7 * 60 = 78s; emits first QueueStats.
            input.pipeInput(
                    queueId.toString(),
                    event(queueId, orgId, 5, base.plusSeconds(200), new TicketCalled("A003", "Desk 1")));
            input.pipeInput(
                    queueId.toString(), event(queueId, orgId, 6, base.plusSeconds(320), new TicketServed("A003")));

            assertThat(output.isEmpty()).isFalse();
            var stats = output.readValue();
            assertThat(stats.getQueueId()).isEqualTo(queueId);
            assertThat(stats.getOrganizationId()).isEqualTo(orgId);
            assertThat(stats.getSampleCount()).isEqualTo(3);
            assertThat(stats.getAverageServiceSeconds()).isEqualTo(78);
            assertThat(liveAverages.get(queueId)).isEqualTo(78);

            // Duplicate sequence 6 is ignored idempotently.
            input.pipeInput(
                    queueId.toString(), event(queueId, orgId, 6, base.plusSeconds(330), new TicketServed("A003")));
            assertThat(output.isEmpty()).isTrue();

            // No-show clears pending call without skewing average.
            input.pipeInput(
                    queueId.toString(),
                    event(queueId, orgId, 7, base.plusSeconds(400), new TicketCalled("A004", "Desk 1")));
            input.pipeInput(
                    queueId.toString(),
                    event(queueId, orgId, 8, base.plusSeconds(450), new TicketMarkedNoShow("A004")));
            assertThat(output.isEmpty()).isTrue();

            // >2h outlier does not alter average or emit stats.
            input.pipeInput(
                    queueId.toString(),
                    event(queueId, orgId, 9, base.plusSeconds(500), new TicketCalled("A005", "Desk 1")));
            input.pipeInput(
                    queueId.toString(), event(queueId, orgId, 10, base.plusSeconds(10_500), new TicketServed("A005")));
            assertThat(output.isEmpty()).isTrue();
            assertThat(liveAverages.get(queueId)).isEqualTo(78);
        }
    }

    private static QueueEvent event(UUID queueId, UUID orgId, long seq, Instant at, Object payload) {
        return QueueEvent.newBuilder()
                .setEventId(UUID.randomUUID())
                .setQueueId(queueId)
                .setOrganizationId(orgId)
                .setSequence(seq)
                .setOccurredAt(at)
                .setPayload(payload)
                .build();
    }
}
