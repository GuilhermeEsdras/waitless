package tech.esdras.waitless.notifications

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import tech.esdras.waitless.WaitlessProperties

@RestController
@RequestMapping("/api")
class PushController(
    private val service: NotificationService,
    private val properties: WaitlessProperties,
) {
    @JvmRecord
    data class PushConfigResponse(
        val enabled: Boolean,
        val publicKey: String?,
    )

    @JvmRecord
    data class SubscribePushRequest(
        @field:NotBlank @field:Size(max = 2048) val endpoint: String,
        @field:NotBlank @field:Size(max = 256) val p256dh: String,
        @field:NotBlank @field:Size(max = 128) val auth: String,
        @field:Size(max = 16) val locale: String?,
    )

    @JvmRecord
    data class UnsubscribePushRequest(
        @field:NotBlank @field:Size(max = 2048) val endpoint: String,
    )

    @GetMapping("/push/config")
    fun config(): PushConfigResponse {
        val push = properties.push()
        val enabled = push != null && push.enabled()
        return PushConfigResponse(enabled = enabled, publicKey = if (enabled) push.publicKey() else null)
    }

    @PostMapping("/tickets/{token}/push")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun subscribe(
        @PathVariable token: String,
        @Valid @RequestBody request: SubscribePushRequest,
    ) {
        service.subscribe(token, request.endpoint, request.p256dh, request.auth, request.locale)
    }

    @DeleteMapping("/tickets/{token}/push")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun unsubscribe(
        @PathVariable token: String,
        @Valid @RequestBody request: UnsubscribePushRequest,
    ) {
        service.unsubscribe(token, request.endpoint)
    }
}
