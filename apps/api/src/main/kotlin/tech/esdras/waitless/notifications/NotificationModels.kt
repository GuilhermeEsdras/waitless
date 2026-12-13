package tech.esdras.waitless.notifications

import java.time.Instant
import java.util.UUID

enum class NotificationKind {
    NEAR_TURN,
    CALLED,
    RECALLED,
}

enum class DeliveryResult {
    SENT,
    GONE,
    FAILED,
}

class RetryableDeliveryException(
    message: String,
    cause: Throwable? = null,
) : RuntimeException(message, cause)

data class PushSubscription(
    val id: UUID,
    val queueId: UUID,
    val queueCode: String,
    val queueName: String,
    val ticketNumber: String,
    val ticketToken: String,
    val endpoint: String,
    val p256dh: String,
    val auth: String,
    val locale: String,
    val notifiedNearAt: Instant?,
    val notifiedCalledAt: Instant?,
)

data class NotificationMessage(
    val kind: NotificationKind,
    val queueName: String,
    val ticketNumber: String,
    val desk: String?,
    val ahead: Int?,
    val urlPath: String,
    val locale: String,
)

/** Delivery strategy for customer turn alerts (Web Push today; extensible to SMS/WhatsApp later). */
interface NotificationChannel {
    fun send(
        subscription: PushSubscription,
        message: NotificationMessage,
    ): DeliveryResult
}
