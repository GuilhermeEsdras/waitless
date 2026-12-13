package tech.esdras.waitless.notifications

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import java.nio.ByteBuffer
import java.nio.charset.StandardCharsets
import java.security.AlgorithmParameters
import java.security.KeyPairGenerator
import java.security.SecureRandom
import java.security.Signature
import java.security.interfaces.ECPublicKey
import java.security.spec.ECGenParameterSpec
import java.time.Instant
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

class WebPushCryptoTest {
    private val b64Enc = Base64.getUrlEncoder().withoutPadding()
    private val b64Dec = Base64.getUrlDecoder()

    @Test
    fun vapidAuthorizationHeaderProducesVerifiableEs256Jwt() {
        val keys = WebPushCrypto.generateVapidKeys()
        val now = Instant.parse("2026-12-09T18:00:00Z")

        val header =
            WebPushCrypto.vapidAuthorizationHeader(
                endpoint = "https://fcm.googleapis.com/fcm/send/abc123",
                subject = "mailto:hello@esdras.tech",
                publicKeyBase64Url = keys.publicKey,
                privateKeyBase64Url = keys.privateKey,
                now = now,
            )

        assertThat(header).startsWith("vapid t=").endsWith(", k=${keys.publicKey}")
        val jwt = header.substringAfter("vapid t=").substringBefore(", k=")
        val parts = jwt.split(".")
        assertThat(parts).hasSize(3)

        val payloadJson = String(b64Dec.decode(parts[1]), StandardCharsets.UTF_8)
        assertThat(payloadJson).contains(""""aud":"https://fcm.googleapis.com"""")
        assertThat(payloadJson).contains(""""sub":"mailto:hello@esdras.tech"""")

        val verifier = Signature.getInstance("SHA256withECDSAinP1363Format")
        verifier.initVerify(WebPushCrypto.decodePublicKey(keys.publicKey))
        verifier.update("${parts[0]}.${parts[1]}".toByteArray(StandardCharsets.US_ASCII))
        assertThat(verifier.verify(b64Dec.decode(parts[2]))).isTrue()
    }

    @Test
    fun aes128GcmPayloadRoundTripsWithRfc8291Decryption() {
        val gen = KeyPairGenerator.getInstance("EC")
        val params = AlgorithmParameters.getInstance("EC").apply { init(ECGenParameterSpec("secp256r1")) }
        gen.initialize(params.getParameterSpec(ECGenParameterSpec::class.java))
        val uaPair = gen.generateKeyPair()
        val uaPublicBytes = WebPushCrypto.encodeUncompressedPoint(uaPair.public as ECPublicKey)
        val uaPublicB64 = b64Enc.encodeToString(uaPublicBytes)

        val authSecret = ByteArray(16).also { SecureRandom().nextBytes(it) }
        val authB64 = b64Enc.encodeToString(authSecret)

        assertThat(WebPushCrypto.isValidSubscriptionKeys(uaPublicB64, authB64)).isTrue()

        val message = """{"title":"You're up: A001","body":"Head to Chair 2."}"""
        val encrypted = WebPushCrypto.encryptAes128Gcm(message.toByteArray(StandardCharsets.UTF_8), uaPublicB64, authB64)

        // Independent RFC 8291 decryption on the subscriber side.
        val buf = ByteBuffer.wrap(encrypted)
        val salt = ByteArray(16).also { buf.get(it) }
        val recordSize = buf.int
        assertThat(recordSize).isEqualTo(4096)
        val idLen = buf.get().toInt() and 0xFF
        assertThat(idLen).isEqualTo(65)
        val asPublicBytes = ByteArray(idLen).also { buf.get(it) }
        val ciphertext = ByteArray(buf.remaining()).also { buf.get(it) }

        val asPublic = WebPushCrypto.decodePublicKey(b64Enc.encodeToString(asPublicBytes))
        val agreement = KeyAgreement.getInstance("ECDH")
        agreement.init(uaPair.private)
        agreement.doPhase(asPublic, true)
        val ecdhSecret = agreement.generateSecret()

        val prkKey = WebPushCrypto.hkdfExtract(authSecret, ecdhSecret)
        val keyInfo = "WebPush: info\u0000".toByteArray(StandardCharsets.US_ASCII) + uaPublicBytes + asPublicBytes
        val ikm = WebPushCrypto.hkdfExpand(prkKey, keyInfo, 32)
        val prk = WebPushCrypto.hkdfExtract(salt, ikm)
        val cek = WebPushCrypto.hkdfExpand(prk, "Content-Encoding: aes128gcm\u0000".toByteArray(StandardCharsets.US_ASCII), 16)
        val nonce = WebPushCrypto.hkdfExpand(prk, "Content-Encoding: nonce\u0000".toByteArray(StandardCharsets.US_ASCII), 12)

        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(cek, "AES"), GCMParameterSpec(128, nonce))
        val decryptedRecord = cipher.doFinal(ciphertext)

        // Strip trailing 0x02 record delimiter.
        assertThat(decryptedRecord.last()).isEqualTo(0x02.toByte())
        val plaintext = String(decryptedRecord.copyOf(decryptedRecord.size - 1), StandardCharsets.UTF_8)
        assertThat(plaintext).isEqualTo(message)
    }
}
