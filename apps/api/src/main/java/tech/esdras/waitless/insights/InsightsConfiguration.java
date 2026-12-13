package tech.esdras.waitless.insights;

import io.confluent.kafka.streams.serdes.avro.SpecificAvroSerde;
import java.nio.file.Path;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.streams.StreamsBuilder;
import org.apache.kafka.streams.StreamsConfig;
import org.apache.kafka.streams.errors.StreamsUncaughtExceptionHandler;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.kafka.autoconfigure.KafkaConnectionDetails;
import org.springframework.boot.kafka.autoconfigure.KafkaProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.KafkaStreamsConfiguration;
import org.springframework.kafka.config.KafkaStreamsInfrastructureCustomizer;
import org.springframework.kafka.config.StreamsBuilderFactoryBean;
import tech.esdras.waitless.contracts.events.v1.QueueEvent;
import tech.esdras.waitless.contracts.events.v1.QueueStats;

/** Wires the Kafka Streams wait-time estimation topology and in-memory read cache. */
@Configuration(proxyBeanMethods = false)
class InsightsConfiguration {

    private static final Logger log = LoggerFactory.getLogger(InsightsConfiguration.class);

    private final ConcurrentHashMap<UUID, Integer> averages = new ConcurrentHashMap<>();

    @Bean
    QueueInsights queueInsights() {
        return new QueueInsights() {
            @Override
            public Optional<Integer> averageServiceSeconds(UUID queueId) {
                return Optional.ofNullable(averages.get(queueId));
            }

            @Override
            public Map<UUID, Integer> averageServiceSeconds(Collection<UUID> queueIds) {
                if (queueIds.isEmpty() || averages.isEmpty()) {
                    return Map.of();
                }
                var found = new HashMap<UUID, Integer>();
                for (UUID id : queueIds) {
                    Integer value = averages.get(id);
                    if (value != null) {
                        found.put(id, value);
                    }
                }
                return found;
            }
        };
    }

    @Bean
    @SuppressWarnings("removal")
    StreamsBuilderFactoryBean insightsStreamsFactory(
            KafkaProperties kafkaProperties, ObjectProvider<KafkaConnectionDetails> connectionDetailsProvider) {
        Map<String, Object> props = new HashMap<>(kafkaProperties.buildStreamsProperties());
        var connectionDetails = connectionDetailsProvider.getIfAvailable();
        var bootstrapServers = connectionDetails != null
                ? connectionDetails.getStreams().getBootstrapServers()
                : kafkaProperties.getBootstrapServers();
        if (bootstrapServers != null && !bootstrapServers.isEmpty()) {
            props.put(StreamsConfig.BOOTSTRAP_SERVERS_CONFIG, String.join(",", bootstrapServers));
        }

        String appId = kafkaProperties.getStreams().getApplicationId();
        props.putIfAbsent(
                StreamsConfig.APPLICATION_ID_CONFIG, appId != null && !appId.isBlank() ? appId : "waitless-insights");
        props.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");
        props.put(StreamsConfig.NUM_STREAM_THREADS_CONFIG, 1);
        props.put(StreamsConfig.STATESTORE_CACHE_MAX_BYTES_CONFIG, 0L);
        props.put(StreamsConfig.COMMIT_INTERVAL_MS_CONFIG, 1_000L);
        props.putIfAbsent(
                StreamsConfig.STATE_DIR_CONFIG,
                Path.of(System.getProperty("java.io.tmpdir"), "waitless-streams-" + UUID.randomUUID())
                        .toString());

        var eventSerde = new SpecificAvroSerde<QueueEvent>();
        eventSerde.configure(props, false);
        var statsSerde = new SpecificAvroSerde<QueueStats>();
        statsSerde.configure(props, false);

        var factory = new StreamsBuilderFactoryBean(new KafkaStreamsConfiguration(props));
        factory.setAutoStartup(kafkaProperties.getStreams().isAutoStartup());
        factory.setCloseTimeout(2);
        factory.setStreamsUncaughtExceptionHandler(exception -> {
            log.warn("Kafka Streams thread hit error, replacing thread", exception);
            return StreamsUncaughtExceptionHandler.StreamThreadExceptionResponse.REPLACE_THREAD;
        });
        factory.setInfrastructureCustomizer(new KafkaStreamsInfrastructureCustomizer() {
            @Override
            public void configureBuilder(StreamsBuilder builder) {
                QueueInsightsTopology.build(builder, eventSerde, statsSerde, averages::put);
            }
        });
        return factory;
    }
}
