package tech.esdras.waitless.notifications

import org.springframework.stereotype.Service
import tech.esdras.waitless.WaitlessProperties
import tech.esdras.waitless.contracts.events.v1.QueueClosed
import tech.esdras.waitless.contracts.events.v1.QueueEvent
import tech.esdras.waitless.contracts.events.v1.QueueOpened
import tech.esdras.waitless.contracts.events.v1.QueuePaused
import tech.esdras.waitless.contracts.events.v1.TicketCalled
import tech.esdras.waitless.contracts.events.v1.TicketCancelled
import tech.esdras.waitless.contracts.events.v1.TicketIssued
import tech.esdras.waitless.contracts.events.v1.TicketMarkedNoShow
import tech.esdras.waitless.contracts.events.v1.TicketRecalled
import tech.esdras.waitless.contracts.events.v1.TicketServed
import tech.esdras.waitless.errors.DomainException
import tech.esdras.waitless.errors.ErrorCode
import tech.esdras.waitless.queueing.Tickets
import java.net.URI
import java.time.Clock
import java.time.Duration
import java.util.UUID

/**
 * Manages customer Web Push subscriptions and decides who to notify ("3 away" and "you're up")
 * idempotently from Kafka queue events.
 */
@Service
class NotificationService(
    private val store: PushSubscriptionStore,
    private val tickets: Tickets,
    private val channel: NotificationChannel,
    private val copy: NotificationCopy,
    private val properties: WaitlessProperties,
    private val clock: Clock,
) {
    companion object {
        const val NEAR_THRESHOLD = 3
        val SUBSCRIPTION_RETENTION: Duration = Duration.ofHours(24)
    }

    fun subscribe(
        token: String,
        endpoint: String,
        p256dh: String,
        auth: String,
        locale: String?,
    ) {
        val cleanEndpoint = endpoint.trim()
        validateEndpoint(cleanEndpoint)
        if (!WebPushCrypto.isValidSubscriptionKeys(p256dh, auth)) {
            throw DomainException(ErrorCode.INVALID_INPUT, "Invalid push subscription keys")
        }
        val active =
            tickets
                .findByToken(token)
                .orElseThrow { DomainException(ErrorCode.TICKET_NOT_FOUND, "Ticket not found") }
        if (active.closed()) {
            throw DomainException(ErrorCode.ILLEGAL_TRANSITION, "Ticket is already closed")
        }
        store.upsert(
            queueId = active.queueId(),
            queueCode = active.queueCode(),
            queueName = active.queueName(),
            ticketNumber = active.number(),
            tokenHash = WebPushCrypto.sha256(token),
            ticketToken = token,
            endpoint = cleanEndpoint,
            p256dh = p256dh,
            auth = auth,
            locale = copy.normalizeLocale(locale),
            now = clock.instant(),
        )
    }

    fun unsubscribe(
        token: String,
        endpoint: String,
    ) {
        store.deleteByTokenAndEndpoint(WebPushCrypto.sha256(token), endpoint.trim())
    }

    fun handle(
        event: QueueEvent,
        isRetry: Boolean,
    ) {
        // These three never notify anyone, and they are most of the traffic.
        if (event.payload is TicketIssued || event.payload is QueueOpened || event.payload is QueuePaused) return
        val queueId = event.queueId
        // By event and not by last sequence: an event that arrives late still has someone to notify.
        if (!isRetry && store.wasApplied(queueId, event.sequence)) return

        var retryFailure: RetryableDeliveryException? = null
        when (val payload = event.payload) {
            is TicketCalled -> {
                retryFailure = mergeFailure(retryFailure, deliverCalled(queueId, payload.number, payload.desk, NotificationKind.CALLED))
                retryFailure = mergeFailure(retryFailure, notifyNearTurn(queueId))
            }

            is TicketRecalled -> {
                retryFailure = mergeFailure(retryFailure, deliverCalled(queueId, payload.number, payload.desk, NotificationKind.RECALLED))
            }

            is TicketCancelled -> {
                store.deleteForTicket(queueId, payload.number)
                retryFailure = mergeFailure(retryFailure, notifyNearTurn(queueId))
            }

            is TicketServed, is TicketMarkedNoShow -> {
                val number =
                    when (payload) {
                        is TicketServed -> payload.number
                        is TicketMarkedNoShow -> payload.number
                        else -> null
                    }
                if (number != null) {
                    store.deleteForTicket(queueId, number)
                }
            }

            is QueueClosed -> {
                store.deleteForQueue(queueId)
            }
        }

        if (retryFailure != null) {
            throw retryFailure
        }
        store.markApplied(queueId, event.sequence, clock.instant())
    }

    fun forgetOldEvents(): Int = store.forgetAppliedBefore(clock.instant().minus(SUBSCRIPTION_RETENTION))

    fun purgeStaleSubscriptions(): Int = store.deleteOlderThan(clock.instant().minus(SUBSCRIPTION_RETENTION))

    private fun deliverCalled(
        queueId: UUID,
        number: String,
        desk: String?,
        kind: NotificationKind,
    ): RetryableDeliveryException? {
        val subscriptions = store.findForTicket(queueId, number)
        var failure: RetryableDeliveryException? = null
        for (sub in subscriptions) {
            if (kind == NotificationKind.CALLED && sub.notifiedCalledAt != null) {
                continue
            }
            val msg =
                NotificationMessage(
                    kind = kind,
                    queueName = sub.queueName,
                    ticketNumber = sub.ticketNumber,
                    desk = desk,
                    ahead = null,
                    urlPath = ticketUrlPath(sub.ticketToken),
                    locale = sub.locale,
                )
            failure = mergeFailure(failure, deliverOne(sub, msg, markCalled = true))
        }
        return failure
    }

    private fun notifyNearTurn(queueId: UUID): RetryableDeliveryException? {
        val waiting = tickets.waitingNumbers(queueId)
        if (waiting.size <= 1) return null
        // Index 0 is next up (0 ahead); indices 1..NEAR_THRESHOLD are 1..3 people behind.
        val targets = waiting.drop(1).take(NEAR_THRESHOLD)
        if (targets.isEmpty()) return null
        val aheadByNumber = targets.withIndex().associate { (idx, num) -> num to (idx + 1) }
        val subscriptions = store.findWaitingNeedingNearNotice(queueId, targets)
        var failure: RetryableDeliveryException? = null
        for (sub in subscriptions) {
            val ahead = aheadByNumber[sub.ticketNumber] ?: continue
            val msg =
                NotificationMessage(
                    kind = NotificationKind.NEAR_TURN,
                    queueName = sub.queueName,
                    ticketNumber = sub.ticketNumber,
                    desk = null,
                    ahead = ahead,
                    urlPath = ticketUrlPath(sub.ticketToken),
                    locale = sub.locale,
                )
            failure = mergeFailure(failure, deliverOne(sub, msg, markCalled = false))
        }
        return failure
    }

    private fun deliverOne(
        sub: PushSubscription,
        msg: NotificationMessage,
        markCalled: Boolean,
    ): RetryableDeliveryException? =
        try {
            when (channel.send(sub, msg)) {
                DeliveryResult.SENT -> {
                    val now = clock.instant()
                    if (markCalled) {
                        store.markCalledNotified(sub.id, now)
                    } else {
                        store.markNearNotified(sub.id, now)
                    }
                }

                DeliveryResult.GONE -> {
                    store.deleteById(sub.id)
                }

                DeliveryResult.FAILED -> {
                    Unit
                }
            }
            null
        } catch (e: RetryableDeliveryException) {
            e
        }

    private fun ticketUrlPath(ticketToken: String): String {
        val basePath = runCatching { URI.create(properties.webUrl()).path?.trimEnd('/') ?: "" }.getOrDefault("")
        return "$basePath/t/$ticketToken"
    }

    private fun validateEndpoint(endpoint: String) {
        if (endpoint.isBlank() || endpoint.length > 2048) {
            throw DomainException(ErrorCode.INVALID_INPUT, "Push endpoint is missing or too long")
        }
        val uri =
            try {
                URI.create(endpoint)
            } catch (_: IllegalArgumentException) {
                throw DomainException(ErrorCode.INVALID_INPUT, "Invalid push endpoint URL")
            }
        val scheme = uri.scheme?.lowercase()
        val host = uri.host?.lowercase()
        val isLocal = host == "localhost" || host == "127.0.0.1"
        if (host.isNullOrBlank() || (scheme != "https" && !(scheme == "http" && isLocal))) {
            throw DomainException(ErrorCode.INVALID_INPUT, "Push endpoint must use HTTPS")
        }
    }

    private fun mergeFailure(
        current: RetryableDeliveryException?,
        next: RetryableDeliveryException?,
    ): RetryableDeliveryException? {
        if (next == null) return current
        if (current == null) return next
        current.addSuppressed(next)
        return current
    }
}
