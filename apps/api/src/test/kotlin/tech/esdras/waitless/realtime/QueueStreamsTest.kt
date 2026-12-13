package tech.esdras.waitless.realtime

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.setup.MockMvcBuilders
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController
import tools.jackson.databind.json.JsonMapper
import java.time.Instant
import java.util.UUID

class QueueStreamsTest {

    private val streams = QueueStreams(JsonMapper.builder().build())
    private val queueId = UUID.randomUUID()
    private val mvc: MockMvc = MockMvcBuilders.standaloneSetup(StreamEndpoint()).build()

    @RestController
    inner class StreamEndpoint {
        @GetMapping("/stream")
        fun open() = streams.open(queueId)
    }

    @Test
    fun `every viewer gets the same bytes, however many came before`() {
        val viewers = List(20) { mvc.perform(get("/stream")).andReturn().response }

        streams.broadcastStats(QueueStatsUpdate(queueId, 90, 3, Instant.now()))

        assertThat(viewers.map { it.contentAsString }.distinct()).hasSize(1)
        assertThat(viewers.last().contentAsString).contains("event:stats\n", "\"averageServiceSeconds\":90").doesNotContain("\n\n\n")
    }
}
