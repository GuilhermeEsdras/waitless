package tech.esdras.waitless.notifications

import org.slf4j.LoggerFactory
import org.springframework.stereotype.Component
import tech.esdras.waitless.WaitlessProperties
import tools.jackson.databind.json.JsonMapper
import java.io.IOException
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.nio.charset.StandardCharsets
import java.time.Clock
import java.time.Duration

/** Sends encrypted RFC 8291 Web Push messages signed with VAPID (RFC 8292). */
@Component
class WebPushChannel(
    private val properties: WaitlessProperties,
    private val copy: NotificationCopy,
    private val json: JsonMapper,
    private val clock: Clock,
) : NotificationChannel {
    private val log = LoggerFactory.getLogger(javaClass)
    private val http =
        HttpClient
            .newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build()

    override fun send(
        subscription: PushSubscription,
        message: NotificationMessage,
    ): DeliveryResult {
        val push = properties.push()
        if (push == null || !push.enabled()) {
            log.debug("Web Push is disabled; skipping delivery for ticket {}", subscription.ticketNumber)
            return DeliveryResult.FAILED
        }

        val rendered = copy.render(message)
        val payloadMap =
            mapOf(
                "title" to rendered.title,
                "body" to rendered.body,
                "url" to message.urlPath,
                "tag" to "waitless-${subscription.queueCode}-${subscription.ticketNumber}",
                "kind" to message.kind.name,
            )
        val plaintext = json.writeValueAsString(payloadMap).toByteArray(StandardCharsets.UTF_8)
        val encrypted = WebPushCrypto.encryptAes128Gcm(plaintext, subscription.p256dh, subscription.auth)
        val authorization =
            WebPushCrypto.vapidAuthorizationHeader(
                endpoint = subscription.endpoint,
                subject = push.subject()!!,
                publicKeyBase64Url = push.publicKey()!!,
                privateKeyBase64Url = push.privateKey()!!,
                now = clock.instant(),
            )

        val request =
            HttpRequest
                .newBuilder(URI.create(subscription.endpoint))
                .timeout(Duration.ofSeconds(10))
                .header("Authorization", authorization)
                .header("Content-Encoding", "aes128gcm")
                .header("Content-Type", "application/octet-stream")
                .header("TTL", "300")
                .header("Urgency", "high")
                .POST(HttpRequest.BodyPublishers.ofByteArray(encrypted))
                .build()

        val response =
            try {
                http.send(request, HttpResponse.BodyHandlers.discarding())
            } catch (e: IOException) {
                throw RetryableDeliveryException("Push endpoint I/O failure for ${subscription.endpoint}", e)
            } catch (e: InterruptedException) {
                Thread.currentThread().interrupt()
                throw RetryableDeliveryException("Push delivery interrupted", e)
            }

        val status = response.statusCode()
        return when {
            status in 200..299 -> {
                DeliveryResult.SENT
            }

            status == 404 || status == 410 -> {
                DeliveryResult.GONE
            }

            status == 429 || status >= 500 -> {
                throw RetryableDeliveryException("Push service returned HTTP $status for ${subscription.endpoint}")
            }

            else -> {
                log.warn("Push service rejected delivery with HTTP {} for queue {}", status, subscription.queueCode)
                DeliveryResult.FAILED
            }
        }
    }
}
