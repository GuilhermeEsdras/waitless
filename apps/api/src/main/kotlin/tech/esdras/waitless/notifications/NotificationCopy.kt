package tech.esdras.waitless.notifications

import org.springframework.core.io.ClassPathResource
import org.springframework.stereotype.Component
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper

/**
 * Push notification copy in English or Brazilian Portuguese, read from the web app's message
 * files (single source of truth).
 */
@Component
class NotificationCopy(
    json: JsonMapper,
) {
    data class Rendered(
        val title: String,
        val body: String,
    )

    private val pushMessages: Map<String, JsonNode> =
        listOf("en", "pt-BR").associateWith { lang ->
            val resource = ClassPathResource("messages/$lang.json")
            resource.inputStream.use { stream ->
                json.readTree(stream).required("push")
            }
        }

    fun normalizeLocale(tag: String?): String = if (tag != null && tag.startsWith("pt", ignoreCase = true)) "pt-BR" else "en"

    fun render(message: NotificationMessage): Rendered {
        val node = pushMessages[normalizeLocale(message.locale)] ?: pushMessages.getValue("en")
        return when (message.kind) {
            NotificationKind.NEAR_TURN -> {
                val ahead = (message.ahead ?: 1).coerceAtLeast(1)
                val bodyKey = if (ahead == 1) "nearBodyOne" else "nearBodyMany"
                Rendered(
                    title = fill(node, "nearTitle", mapOf("queue" to message.queueName)),
                    body = fill(node, bodyKey, mapOf("number" to message.ticketNumber, "count" to ahead.toString())),
                )
            }

            NotificationKind.CALLED, NotificationKind.RECALLED -> {
                val title = fill(node, "calledTitle", mapOf("number" to message.ticketNumber))
                val body =
                    if (!message.desk.isNullOrBlank()) {
                        fill(node, "calledBodyDesk", mapOf("queue" to message.queueName, "desk" to message.desk))
                    } else {
                        fill(node, "calledBodyNoDesk", mapOf("queue" to message.queueName))
                    }
                Rendered(title = title, body = body)
            }
        }
    }

    private fun fill(
        node: JsonNode,
        key: String,
        values: Map<String, String>,
    ): String {
        var text = node.required(key).asString()
        for ((k, v) in values) {
            text = text.replace("{$k}", v)
        }
        return text
    }
}
