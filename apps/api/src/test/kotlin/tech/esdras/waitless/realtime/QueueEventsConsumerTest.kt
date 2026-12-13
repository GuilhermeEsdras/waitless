package tech.esdras.waitless.realtime

import org.apache.kafka.common.TopicPartition
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.mockito.Mockito.mockingDetails
import org.springframework.kafka.listener.ConsumerSeekAware.ConsumerSeekCallback
import tools.jackson.databind.json.JsonMapper

class QueueEventsConsumerTest {

    private val partitions = mapOf(TopicPartition("waitless.queue.events.v1", 0) to 42L)

    @Test
    fun `starts at the moment the instance came up, so calls made while joining the group are not lost`() {
        val before = System.currentTimeMillis()
        val consumer = QueueEventsConsumer(QueueStreams(JsonMapper.builder().build()))
        val after = System.currentTimeMillis()
        val callback = mock(ConsumerSeekCallback::class.java)

        consumer.onPartitionsAssigned(partitions, callback)

        val seek = mockingDetails(callback).invocations.single()
        assertThat(seek.method.name).isEqualTo("seekToTimestamp")
        assertThat(seek.arguments[0] as Collection<*>).containsExactlyElementsOf(partitions.keys)
        assertThat(seek.arguments[1] as Long).isBetween(before, after)
    }

    @Test
    fun `a later rebalance carries on from the committed offsets`() {
        val consumer = QueueEventsConsumer(QueueStreams(JsonMapper.builder().build()))
        consumer.onPartitionsAssigned(partitions, mock(ConsumerSeekCallback::class.java))
        val second = mock(ConsumerSeekCallback::class.java)

        consumer.onPartitionsAssigned(partitions, second)

        assertThat(mockingDetails(second).invocations).isEmpty()
    }
}
