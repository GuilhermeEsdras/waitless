package tech.esdras.waitless.notifications

import java.math.BigInteger
import java.net.URI
import java.nio.ByteBuffer
import java.nio.charset.StandardCharsets
import java.security.AlgorithmParameters
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.MessageDigest
import java.security.SecureRandom
import java.security.Signature
import java.security.interfaces.ECPrivateKey
import java.security.interfaces.ECPublicKey
import java.security.spec.ECGenParameterSpec
import java.security.spec.ECParameterSpec
import java.security.spec.ECPoint
import java.security.spec.ECPrivateKeySpec
import java.security.spec.ECPublicKeySpec
import java.time.Instant
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * Pure JDK 25 Web Push cryptography: VAPID JWT signing (RFC 8292) and payload encryption using
 * `aes128gcm` (RFC 8291 / RFC 8188). No third-party crypto dependency needed.
 */
object WebPushCrypto {
    private const val CURVE = "secp256r1"
    private const val RECORD_SIZE = 4096
    private val random = SecureRandom()
    private val b64Enc = Base64.getUrlEncoder().withoutPadding()
    private val b64Dec = Base64.getUrlDecoder()

    private val p256Params: ECParameterSpec by lazy {
        val params = AlgorithmParameters.getInstance("EC")
        params.init(ECGenParameterSpec(CURVE))
        params.getParameterSpec(ECParameterSpec::class.java)
    }

    @JvmRecord
    data class VapidKeys(
        val publicKey: String,
        val privateKey: String,
    )

    @JvmStatic
    fun generateVapidKeys(): VapidKeys {
        val gen = KeyPairGenerator.getInstance("EC")
        gen.initialize(ECGenParameterSpec(CURVE), random)
        val pair = gen.generateKeyPair()
        val pub = encodeUncompressedPoint(pair.public as ECPublicKey)
        val priv = toFixed32((pair.private as ECPrivateKey).s)
        return VapidKeys(b64Enc.encodeToString(pub), b64Enc.encodeToString(priv))
    }

    fun isValidSubscriptionKeys(
        p256dh: String,
        auth: String,
    ): Boolean =
        try {
            val pubBytes = b64Dec.decode(p256dh)
            val authBytes = b64Dec.decode(auth)
            if (pubBytes.size != 65 || pubBytes[0] != 0x04.toByte() || authBytes.size != 16) {
                false
            } else {
                decodePublicKey(p256dh)
                true
            }
        } catch (_: Exception) {
            false
        }

    fun decodePublicKey(base64Url: String): ECPublicKey {
        val bytes = b64Dec.decode(base64Url)
        require(bytes.size == 65 && bytes[0] == 0x04.toByte()) { "Invalid uncompressed P-256 public key" }
        val x = BigInteger(1, bytes.copyOfRange(1, 33))
        val y = BigInteger(1, bytes.copyOfRange(33, 65))
        val spec = ECPublicKeySpec(ECPoint(x, y), p256Params)
        return KeyFactory.getInstance("EC").generatePublic(spec) as ECPublicKey
    }

    fun decodePrivateKey(base64Url: String): ECPrivateKey {
        val bytes = b64Dec.decode(base64Url)
        require(bytes.size == 32) { "Invalid raw 32-byte P-256 private key" }
        val spec = ECPrivateKeySpec(BigInteger(1, bytes), p256Params)
        return KeyFactory.getInstance("EC").generatePrivate(spec) as ECPrivateKey
    }

    fun encodeUncompressedPoint(key: ECPublicKey): ByteArray {
        val out = ByteArray(65)
        out[0] = 0x04
        toFixed32(key.w.affineX).copyInto(out, 1)
        toFixed32(key.w.affineY).copyInto(out, 33)
        return out
    }

    /** Produces the RFC 8292 `Authorization` header (`vapid t=<jwt>, k=<publicKey>`). */
    fun vapidAuthorizationHeader(
        endpoint: String,
        subject: String,
        publicKeyBase64Url: String,
        privateKeyBase64Url: String,
        now: Instant,
    ): String {
        val uri = URI.create(endpoint)
        val portPart = if (uri.port != -1) ":${uri.port}" else ""
        val audience = "${uri.scheme}://${uri.host}$portPart"
        val exp = now.plusSeconds(12 * 3600).epochSecond

        val headerJson = """{"typ":"JWT","alg":"ES256"}"""
        val payloadJson = """{"aud":"$audience","exp":$exp,"sub":"${escapeJson(subject)}"}"""
        val signingInput = "${b64Enc.encodeToString(headerJson.toByteArray(StandardCharsets.UTF_8))}.${
            b64Enc.encodeToString(payloadJson.toByteArray(StandardCharsets.UTF_8))
        }"

        val sig = Signature.getInstance("SHA256withECDSAinP1363Format")
        sig.initSign(decodePrivateKey(privateKeyBase64Url))
        sig.update(signingInput.toByteArray(StandardCharsets.US_ASCII))
        val signatureBytes = sig.sign()

        val jwt = "$signingInput.${b64Enc.encodeToString(signatureBytes)}"
        return "vapid t=$jwt, k=$publicKeyBase64Url"
    }

    /** Encrypts a UTF-8 Web Push payload according to RFC 8291 (`aes128gcm`). */
    fun encryptAes128Gcm(
        plaintext: ByteArray,
        uaPublicBase64Url: String,
        authSecretBase64Url: String,
    ): ByteArray {
        val uaPublic = decodePublicKey(uaPublicBase64Url)
        val uaPublicBytes = encodeUncompressedPoint(uaPublic)
        val authSecret = b64Dec.decode(authSecretBase64Url)
        require(authSecret.size == 16) { "Auth secret must be 16 bytes" }

        val gen = KeyPairGenerator.getInstance("EC")
        gen.initialize(ECGenParameterSpec(CURVE), random)
        val asPair = gen.generateKeyPair()
        val asPublicBytes = encodeUncompressedPoint(asPair.public as ECPublicKey)

        val agreement = KeyAgreement.getInstance("ECDH")
        agreement.init(asPair.private)
        agreement.doPhase(uaPublic, true)
        val ecdhSecret = agreement.generateSecret()

        val prkKey = hkdfExtract(authSecret, ecdhSecret)
        val keyInfo = "WebPush: info\u0000".toByteArray(StandardCharsets.US_ASCII) + uaPublicBytes + asPublicBytes
        val ikm = hkdfExpand(prkKey, keyInfo, 32)

        val salt = ByteArray(16)
        random.nextBytes(salt)

        val prk = hkdfExtract(salt, ikm)
        val cek = hkdfExpand(prk, "Content-Encoding: aes128gcm\u0000".toByteArray(StandardCharsets.US_ASCII), 16)
        val nonce = hkdfExpand(prk, "Content-Encoding: nonce\u0000".toByteArray(StandardCharsets.US_ASCII), 12)

        val record = plaintext + byteArrayOf(0x02)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(cek, "AES"), GCMParameterSpec(128, nonce))
        val ciphertext = cipher.doFinal(record)

        val header =
            ByteBuffer
                .allocate(16 + 4 + 1 + 65)
                .put(salt)
                .putInt(RECORD_SIZE)
                .put(65.toByte())
                .put(asPublicBytes)
                .array()

        return header + ciphertext
    }

    fun sha256(value: String): ByteArray = MessageDigest.getInstance("SHA-256").digest(value.toByteArray(StandardCharsets.UTF_8))

    internal fun hkdfExtract(
        salt: ByteArray,
        ikm: ByteArray,
    ): ByteArray {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(if (salt.isEmpty()) ByteArray(32) else salt, "HmacSHA256"))
        return mac.doFinal(ikm)
    }

    internal fun hkdfExpand(
        prk: ByteArray,
        info: ByteArray,
        length: Int,
    ): ByteArray {
        require(length <= 32) { "HKDF expand length <= 32 expected" }
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(prk, "HmacSHA256"))
        mac.update(info)
        mac.update(0x01.toByte())
        return mac.doFinal().copyOf(length)
    }

    private fun toFixed32(value: BigInteger): ByteArray {
        val raw = value.toByteArray()
        return when {
            raw.size == 32 -> raw
            raw.size > 32 -> raw.copyOfRange(raw.size - 32, raw.size)
            else -> ByteArray(32 - raw.size) + raw
        }
    }

    private fun escapeJson(value: String): String = value.replace("\\", "\\\\").replace("\"", "\\\"")
}
