package tech.esdras.waitless.notifications

import org.springframework.jdbc.core.simple.JdbcClient
import org.springframework.stereotype.Component
import java.sql.ResultSet
import java.sql.Timestamp
import java.time.Instant
import java.util.UUID

interface PushSubscriptionStore {
    fun upsert(
        queueId: UUID,
        queueCode: String,
        queueName: String,
        ticketNumber: String,
        tokenHash: ByteArray,
        ticketToken: String,
        endpoint: String,
        p256dh: String,
        auth: String,
        locale: String,
        now: Instant,
    )

    fun deleteByTokenAndEndpoint(
        tokenHash: ByteArray,
        endpoint: String,
    ): Int

    fun findForTicket(
        queueId: UUID,
        ticketNumber: String,
    ): List<PushSubscription>

    fun findWaitingNeedingNearNotice(
        queueId: UUID,
        ticketNumbers: List<String>,
    ): List<PushSubscription>

    fun markNearNotified(
        id: UUID,
        at: Instant,
    )

    fun markCalledNotified(
        id: UUID,
        at: Instant,
    )

    fun deleteById(id: UUID)

    fun deleteForTicket(
        queueId: UUID,
        ticketNumber: String,
    ): Int

    fun deleteForQueue(queueId: UUID): Int

    fun deleteOlderThan(cutoff: Instant): Int

    fun wasApplied(
        queueId: UUID,
        sequence: Long,
    ): Boolean

    fun markApplied(
        queueId: UUID,
        sequence: Long,
        at: Instant,
    )

    fun forgetAppliedBefore(cutoff: Instant): Int
}

@Component
class JdbcPushSubscriptionStore(
    private val jdbc: JdbcClient,
) : PushSubscriptionStore {
    override fun upsert(
        queueId: UUID,
        queueCode: String,
        queueName: String,
        ticketNumber: String,
        tokenHash: ByteArray,
        ticketToken: String,
        endpoint: String,
        p256dh: String,
        auth: String,
        locale: String,
        now: Instant,
    ) {
        jdbc
            .sql(
                """
                insert into notifications.push_subscription (
                    id, queue_id, queue_code, queue_name, ticket_number, ticket_token_hash, ticket_token,
                    endpoint, p256dh, auth, locale, created_at
                ) values (
                    :id, :queueId, :queueCode, :queueName, :ticketNumber, :tokenHash, :ticketToken,
                    :endpoint, :p256dh, :auth, :locale, :createdAt
                )
                on conflict (ticket_token_hash, endpoint) do update set
                    p256dh = excluded.p256dh,
                    auth = excluded.auth,
                    locale = excluded.locale,
                    queue_name = excluded.queue_name
                """.trimIndent(),
            ).param("id", UUID.randomUUID())
            .param("queueId", queueId)
            .param("queueCode", queueCode)
            .param("queueName", queueName)
            .param("ticketNumber", ticketNumber)
            .param("tokenHash", tokenHash)
            .param("ticketToken", ticketToken)
            .param("endpoint", endpoint)
            .param("p256dh", p256dh)
            .param("auth", auth)
            .param("locale", locale)
            .param("createdAt", Timestamp.from(now))
            .update()
    }

    override fun deleteByTokenAndEndpoint(
        tokenHash: ByteArray,
        endpoint: String,
    ): Int =
        jdbc
            .sql("delete from notifications.push_subscription where ticket_token_hash = :hash and endpoint = :endpoint")
            .param("hash", tokenHash)
            .param("endpoint", endpoint)
            .update()

    override fun findForTicket(
        queueId: UUID,
        ticketNumber: String,
    ): List<PushSubscription> =
        jdbc
            .sql(
                """
                select * from notifications.push_subscription
                where queue_id = :queueId and ticket_number = :ticketNumber
                """.trimIndent(),
            ).param("queueId", queueId)
            .param("ticketNumber", ticketNumber)
            .query { rs, _ -> map(rs) }
            .list()

    override fun findWaitingNeedingNearNotice(
        queueId: UUID,
        ticketNumbers: List<String>,
    ): List<PushSubscription> {
        if (ticketNumbers.isEmpty()) return emptyList()
        return jdbc
            .sql(
                """
                select * from notifications.push_subscription
                where queue_id = :queueId
                  and ticket_number in (:numbers)
                  and notified_near_at is null
                """.trimIndent(),
            ).param("queueId", queueId)
            .param("numbers", ticketNumbers)
            .query { rs, _ -> map(rs) }
            .list()
    }

    override fun markNearNotified(
        id: UUID,
        at: Instant,
    ) {
        jdbc
            .sql("update notifications.push_subscription set notified_near_at = :at where id = :id")
            .param("at", Timestamp.from(at))
            .param("id", id)
            .update()
    }

    override fun markCalledNotified(
        id: UUID,
        at: Instant,
    ) {
        jdbc
            .sql("update notifications.push_subscription set notified_called_at = :at where id = :id")
            .param("at", Timestamp.from(at))
            .param("id", id)
            .update()
    }

    override fun deleteById(id: UUID) {
        jdbc
            .sql("delete from notifications.push_subscription where id = :id")
            .param("id", id)
            .update()
    }

    override fun deleteForTicket(
        queueId: UUID,
        ticketNumber: String,
    ): Int =
        jdbc
            .sql("delete from notifications.push_subscription where queue_id = :queueId and ticket_number = :ticketNumber")
            .param("queueId", queueId)
            .param("ticketNumber", ticketNumber)
            .update()

    override fun deleteForQueue(queueId: UUID): Int =
        jdbc
            .sql("delete from notifications.push_subscription where queue_id = :queueId")
            .param("queueId", queueId)
            .update()

    override fun deleteOlderThan(cutoff: Instant): Int =
        jdbc
            .sql("delete from notifications.push_subscription where created_at < :cutoff")
            .param("cutoff", Timestamp.from(cutoff))
            .update()

    override fun wasApplied(
        queueId: UUID,
        sequence: Long,
    ): Boolean =
        jdbc
            .sql("select exists (select 1 from notifications.applied_event where queue_id = :queueId and sequence = :seq)")
            .param("queueId", queueId)
            .param("seq", sequence)
            .query(Boolean::class.java)
            .single()

    override fun markApplied(
        queueId: UUID,
        sequence: Long,
        at: Instant,
    ) {
        jdbc
            .sql(
                """
                insert into notifications.applied_event (queue_id, sequence, applied_at)
                values (:queueId, :seq, :at)
                on conflict do nothing
                """.trimIndent(),
            ).param("queueId", queueId)
            .param("seq", sequence)
            .param("at", Timestamp.from(at))
            .update()
    }

    override fun forgetAppliedBefore(cutoff: Instant): Int =
        jdbc
            .sql("delete from notifications.applied_event where applied_at < :cutoff")
            .param("cutoff", Timestamp.from(cutoff))
            .update()

    private fun map(rs: ResultSet): PushSubscription =
        PushSubscription(
            id = rs.getObject("id", UUID::class.java),
            queueId = rs.getObject("queue_id", UUID::class.java),
            queueCode = rs.getString("queue_code"),
            queueName = rs.getString("queue_name"),
            ticketNumber = rs.getString("ticket_number"),
            ticketToken = rs.getString("ticket_token"),
            endpoint = rs.getString("endpoint"),
            p256dh = rs.getString("p256dh"),
            auth = rs.getString("auth"),
            locale = rs.getString("locale"),
            notifiedNearAt = rs.getTimestamp("notified_near_at")?.toInstant(),
            notifiedCalledAt = rs.getTimestamp("notified_called_at")?.toInstant(),
        )
}
