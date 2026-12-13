package tech.esdras.waitless.queueing.adapter.web;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.identity.AccountPrincipal;
import tech.esdras.waitless.queueing.application.DisplayStore.PairedDisplay;
import tech.esdras.waitless.queueing.application.Displays;
import tech.esdras.waitless.queueing.application.Staff;
import tech.esdras.waitless.queueing.domain.QueueCode;

/** TV pairing: the TV's side (its token) and the staff side (the console). */
@RestController
@RequestMapping("/api")
class DisplayController {

    private final Displays displays;
    private final WaitlessProperties properties;

    DisplayController(Displays displays, WaitlessProperties properties) {
        this.displays = displays;
        this.properties = properties;
    }

    record PairingResponse(String token, String pairingCode, String expiresAt) {}

    /** What a TV should show: its pairing code while it waits, or the queue it was paired to. */
    record DisplayStateResponse(
            boolean paired,
            @Nullable String pairingCode,
            @Nullable String expiresAt,
            @Nullable String queueCode) {}

    record PairDisplayRequest(@Size(max = 20) String pairingCode) {}

    record DisplayView(String id, String pairedAt, @Nullable String lastSeenAt) {}

    @PostMapping("/displays")
    @ResponseStatus(HttpStatus.CREATED)
    PairingResponse start() {
        var pairing = displays.start();
        return new PairingResponse(
                pairing.token(), pairing.code().value(), pairing.expiresAt().toString());
    }

    @GetMapping("/displays/current")
    DisplayStateResponse current(@RequestHeader(name = "X-Display-Token", required = false) @Nullable String token) {
        var state = displays.current(token);
        return new DisplayStateResponse(
                state.queueCode() != null,
                state.pairingCode() == null ? null : state.pairingCode().value(),
                state.pairingExpiresAt() == null
                        ? null
                        : state.pairingExpiresAt().toString(),
                state.queueCode() == null ? null : state.queueCode().value());
    }

    @GetMapping("/queues/{code}/displays")
    List<DisplayView> list(
            @PathVariable String code,
            @RequestHeader(name = "X-Staff-Key", required = false) @Nullable String staffKey,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me) {
        return displays.list(QueueCode.parse(code), staff(staffKey, me)).stream()
                .map(DisplayController::view)
                .toList();
    }

    @PostMapping("/queues/{code}/displays")
    @ResponseStatus(HttpStatus.CREATED)
    DisplayView pair(
            @PathVariable String code,
            @RequestHeader(name = "X-Staff-Key", required = false) @Nullable String staffKey,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me,
            @RequestBody PairDisplayRequest request) {
        return view(displays.pair(QueueCode.parse(code), staff(staffKey, me), request.pairingCode()));
    }

    @DeleteMapping("/queues/{code}/displays/{id}")
    ResponseEntity<Void> unpair(
            @PathVariable String code,
            @PathVariable UUID id,
            @RequestHeader(name = "X-Staff-Key", required = false) @Nullable String staffKey,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me) {
        displays.unpair(QueueCode.parse(code), staff(staffKey, me), id);
        return ResponseEntity.noContent().build();
    }

    private Staff staff(@Nullable String staffKey, @Nullable AccountPrincipal me) {
        boolean isSuperadmin = me != null && properties.isAdmin(me.email());
        return new Staff(staffKey, me == null ? null : me.accountId(), isSuperadmin);
    }

    private static DisplayView view(PairedDisplay display) {
        return new DisplayView(
                display.id().toString(),
                display.pairedAt().toString(),
                display.lastSeenAt() == null ? null : display.lastSeenAt().toString());
    }
}
