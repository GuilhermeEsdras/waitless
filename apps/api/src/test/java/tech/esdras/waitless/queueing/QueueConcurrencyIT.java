package tech.esdras.waitless.queueing;

import static org.assertj.core.api.Assertions.assertThat;

import io.confluent.kafka.serializers.KafkaAvroDeserializer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.testcontainers.kafka.KafkaContainer;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.contracts.events.v1.QueueEvent;
import tech.esdras.waitless.contracts.events.v1.TicketIssued;
import tech.esdras.waitless.queueing.application.QueueCommands;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.TicketNumber;

/** The two concurrency guarantees, against a real PostgreSQL, plus the outbox reaching Kafka. */
@IntegrationTest
class QueueConcurrencyIT {

    @Autowired
    QueueCommands commands;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    KafkaContainer kafka;

    @Test
    void parallelTicketsGetEveryNumberExactlyOnce() throws Exception {
        var queue = commands.createQueue("Haircut", "A");
        var numbers = runInParallel(
                200,
                i -> () -> commands.takeTicket(queue.code(), UUID.randomUUID().toString(), null)
                        .number());

        assertThat(numbers)
                .extracting(TicketNumber::sequence)
                .doesNotHaveDuplicates()
                .hasSize(200);
        assertThat(numbers.stream().mapToInt(TicketNumber::sequence).max().orElseThrow())
                .isEqualTo(200);
    }

    @Test
    void aRetriedRequestReturnsTheSameTicket() throws Exception {
        var queue = commands.createQueue("Clinic", "C");
        var key = UUID.randomUUID().toString();
        var tickets = runInParallel(20, i -> () -> commands.takeTicket(queue.code(), key, "Ana"));

        assertThat(tickets)
                .extracting(QueueCommands.IssuedTicket::token)
                .containsOnly(tickets.getFirst().token());
        assertThat(tickets).extracting(QueueCommands.IssuedTicket::number).containsOnly(new TicketNumber('C', 1));
    }

    @Test
    void parallelDesksNeverCallTheSameTicket() throws Exception {
        var queue = commands.createQueue("Food bank", "F");
        for (int i = 0; i < 100; i++) {
            commands.takeTicket(queue.code(), UUID.randomUUID().toString(), null);
        }
        var called = new ConcurrentLinkedQueue<TicketNumber>();
        runInParallel(12, desk -> () -> {
            Optional<TicketNumber> next;
            while ((next = commands.callNext(queue.code(), UUID.randomUUID().toString(), "Desk " + desk)).isPresent()) {
                called.add(next.get());
            }
            return null;
        });

        assertThat(called).hasSize(100).doesNotHaveDuplicates();
        assertThat(waitingCount(queue.code())).isZero();
    }

    @Test
    void everyChangeReachesKafkaInOrderForItsQueue() {
        var queue = commands.createQueue("Food truck", "T");
        for (int i = 0; i < 5; i++) {
            commands.takeTicket(queue.code(), UUID.randomUUID().toString(), null);
        }

        var events = readQueueEvents(queue.queueId(), 6);
        assertThat(events).extracting(QueueEvent::getSequence).containsExactly(1L, 2L, 3L, 4L, 5L, 6L);
        assertThat(events.subList(1, 6))
                .extracting(e -> ((TicketIssued) e.getPayload()).getNumber())
                .containsExactlyInAnyOrder("T001", "T002", "T003", "T004", "T005");
    }

    private int waitingCount(QueueCode code) {
        return jdbc.sql(
                        "select count(*) from ticket t join queue q on q.id = t.queue_id where q.public_code = :c and t.status = 'WAITING'")
                .param("c", code.value())
                .query(Integer.class)
                .single();
    }

    private List<QueueEvent> readQueueEvents(UUID queueId, int expected) {
        var config = Map.<String, Object>of(
                ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG,
                kafka.getBootstrapServers(),
                ConsumerConfig.GROUP_ID_CONFIG,
                "test-" + UUID.randomUUID(),
                ConsumerConfig.AUTO_OFFSET_RESET_CONFIG,
                "earliest",
                "schema.registry.url",
                "mock://waitless-test",
                "specific.avro.reader",
                true);
        var values = new KafkaAvroDeserializer();
        values.configure(config, false);
        try (var consumer = new KafkaConsumer<>(config, new StringDeserializer(), values)) {
            consumer.subscribe(List.of("waitless.queue.events.v1"));
            var found = new ArrayList<QueueEvent>();
            var deadline = System.nanoTime() + Duration.ofSeconds(30).toNanos();
            while (found.size() < expected && System.nanoTime() < deadline) {
                for (var record : consumer.poll(Duration.ofMillis(500))) {
                    if (record.value() instanceof QueueEvent event
                            && event.getQueueId().equals(queueId)) {
                        found.add(event);
                    }
                }
            }
            found.sort((a, b) -> Long.compare(a.getSequence(), b.getSequence()));
            return found;
        }
    }

    private static <T> List<T> runInParallel(int count, java.util.function.IntFunction<Callable<T>> task)
            throws Exception {
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            Collection<Callable<T>> tasks = new ArrayList<>();
            for (int i = 0; i < count; i++) {
                tasks.add(task.apply(i));
            }
            var results = new ArrayList<T>();
            for (Future<T> future : executor.invokeAll(tasks)) {
                results.add(future.get());
            }
            return results;
        }
    }
}
