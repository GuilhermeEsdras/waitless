package tech.esdras.waitless.queueing.adapter.web;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Size;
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
import tech.esdras.waitless.audit.AuditTrail;
import tech.esdras.waitless.audit.RateLimiter;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.identity.AccountPrincipal;
import tech.esdras.waitless.queueing.application.QueueAdmin;
import tech.esdras.waitless.queueing.application.QueueCommands;
import tech.esdras.waitless.queueing.application.QueueReads;
import tech.esdras.waitless.queueing.application.Staff;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.TicketNumber;

/** Translates HTTP into use case calls. No rules live here. */
@RestController
@RequestMapping("/api")
class QueueController {

    private final QueueCommands commands;
    private final QueueReads reads;
    private final QueueAdmin admin;
    private final WaitlessProperties properties;
    private final AuditTrail audit;
    private final RateLimiter rateLimiter;

    QueueController(
            QueueCommands commands,
            QueueReads reads,
            QueueAdmin admin,
            WaitlessProperties properties,
            AuditTrail audit,
            RateLimiter rateLimiter) {
        this.commands = commands;
        this.reads = reads;
        this.admin = admin;
        this.properties = properties;
        this.audit = audit;
        this.rateLimiter = rateLimiter;
    }

    record CreateQueueRequest(
            @Nullable @Size(max = 60) String name,
            @Nullable @Size(max = 1) String prefix) {}

    record CreateQueueResponse(String queueId, String code, String name, String staffKey) {}

    record TakeTicketRequest(@Nullable @Size(max = 30) String firstName) {}

    record TicketResponse(String token, String number, String queueCode) {}

    record CallNextRequest(@Nullable @Size(max = 20) String desk) {}

    record CallNextResponse(String number) {}

    // Customer side

    @PostMapping("/queues")
    @ResponseStatus(HttpStatus.CREATED)
    CreateQueueResponse create(
            @RequestBody CreateQueueRequest request,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me,
            HttpServletRequest httpRequest) {
        if (me == null) {
            rateLimiter.checkQueueCreate(httpRequest);
        }
        var created = commands.createQueue(request.name(), request.prefix());
        audit.record(
                "QUEUE_CREATED",
                me == null ? "anonymous" : me.email(),
                "web:/new",
                "QUEUE",
                created.code().value(),
                created.name(),
                null,
                httpRequest);
        return new CreateQueueResponse(
                created.queueId().toString(), created.code().value(), created.name(), created.staffKey());
    }

    @GetMapping("/queues/{code}/board")
    QueueReads.Board board(@PathVariable String code) {
        return reads.board(QueueCode.parse(code)).orElseThrow(QueueController::queueNotFound);
    }

    /** What a printed poster shows: the queue, the business and the language it speaks. */
    @GetMapping("/queues/{code}/card")
    QueueReads.QueueCard card(@PathVariable String code) {
        return admin.card(QueueCode.parse(code));
    }

    @PostMapping("/queues/{code}/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    TicketResponse take(
            @PathVariable String code,
            @RequestHeader(name = "Idempotency-Key", required = false) String key,
            @RequestBody(required = false) TakeTicketRequest request,
            HttpServletRequest httpRequest) {
        rateLimiter.checkTicketTake(httpRequest);
        var issued = commands.takeTicket(QueueCode.parse(code), key, request == null ? null : request.firstName());
        return new TicketResponse(
                issued.token(), issued.number().label(), issued.queueCode().value());
    }

    @GetMapping("/tickets/{token}")
    QueueReads.TicketView ticket(@PathVariable String token) {
        return reads.ticket(token)
                .orElseThrow(() -> new DomainException(ErrorCode.TICKET_NOT_FOUND, "Ticket not found"));
    }

    @DeleteMapping("/tickets/{token}")
    ResponseEntity<Void> leave(@PathVariable String token) {
        commands.cancelByToken(token);
        return ResponseEntity.noContent().build();
    }

    // Staff side: the queue's staff link (X-Staff-Key), or a signed-in member of its organization

    @GetMapping("/queues/{code}/console")
    QueueReads.Console console(
            @PathVariable String code,
            @RequestHeader(name = "X-Staff-Key", required = false) String staffKey,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me) {
        var queueCode = staff(code, staffKey, me);
        return reads.console(queueCode).orElseThrow(QueueController::queueNotFound);
    }

    @PostMapping("/queues/{code}/call-next")
    ResponseEntity<CallNextResponse> callNext(
            @PathVariable String code,
            @RequestHeader(name = "X-Staff-Key", required = false) String staffKey,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me,
            @RequestHeader(name = "Idempotency-Key", required = false) String key,
            @RequestBody(required = false) CallNextRequest request) {
        var called = commands.callNext(staff(code, staffKey, me), key, request == null ? null : request.desk());
        return called.map(number -> ResponseEntity.ok(new CallNextResponse(number.label())))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/queues/{code}/walk-ins")
    @ResponseStatus(HttpStatus.CREATED)
    TicketResponse walkIn(
            @PathVariable String code,
            @RequestHeader(name = "X-Staff-Key", required = false) String staffKey,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me,
            @RequestHeader(name = "Idempotency-Key", required = false) String key,
            @RequestBody(required = false) TakeTicketRequest request) {
        var issued = commands.takeTicket(staff(code, staffKey, me), key, request == null ? null : request.firstName());
        return new TicketResponse(
                issued.token(), issued.number().label(), issued.queueCode().value());
    }

    @PostMapping("/queues/{code}/tickets/{number}/{action}")
    ResponseEntity<Void> change(
            @PathVariable String code,
            @PathVariable String number,
            @PathVariable String action,
            @RequestHeader(name = "X-Staff-Key", required = false) String staffKey,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me) {
        var queueCode = staff(code, staffKey, me);
        var ticket = TicketNumber.parse(number);
        switch (action) {
            case "recall" -> commands.recall(queueCode, ticket);
            case "serve" -> commands.serve(queueCode, ticket);
            case "no-show" -> commands.markNoShow(queueCode, ticket);
            case "cancel" -> commands.cancelByStaff(queueCode, ticket);
            default -> throw new DomainException(ErrorCode.INVALID_INPUT, "Unknown action " + action);
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/queues/{code}/{status:open|pause|close}")
    ResponseEntity<Void> status(
            @PathVariable String code,
            @PathVariable String status,
            @RequestHeader(name = "X-Staff-Key", required = false) String staffKey,
            @Parameter(hidden = true) @AuthenticationPrincipal @Nullable AccountPrincipal me) {
        var target = switch (status) {
            case "open" -> QueueStatus.OPEN;
            case "pause" -> QueueStatus.PAUSED;
            default -> QueueStatus.CLOSED;
        };
        commands.changeStatus(staff(code, staffKey, me), target);
        return ResponseEntity.noContent().build();
    }

    private QueueCode staff(String code, @Nullable String staffKey, @Nullable AccountPrincipal me) {
        var queueCode = QueueCode.parse(code);
        boolean isSuperadmin = me != null && properties.isAdmin(me.email());
        commands.requireStaff(queueCode, new Staff(staffKey, me == null ? null : me.accountId(), isSuperadmin));
        return queueCode;
    }

    private static DomainException queueNotFound() {
        return new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code");
    }
}
