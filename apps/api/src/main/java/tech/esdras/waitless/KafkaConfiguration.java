package tech.esdras.waitless;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

/** Topics this app owns. The free Kafka plan allows five, so every new topic needs a reason. */
@Configuration(proxyBeanMethods = false)
class KafkaConfiguration {

    public static final String QUEUE_EVENTS = "waitless.queue.events.v1";
    public static final String QUEUE_STATS = "waitless.queue.stats.v1";

    @Bean
    NewTopic queueEventsTopic() {
        return TopicBuilder.name(QUEUE_EVENTS).partitions(2).build();
    }

    @Bean
    NewTopic queueStatsTopic() {
        return TopicBuilder.name(QUEUE_STATS).partitions(1).build();
    }
}
