package tech.esdras.waitless.queueing.adapter.web;

import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.queueing.application.QueueCommands;
import tech.esdras.waitless.queueing.application.QueueReads;
import tech.esdras.waitless.queueing.domain.DomainException;
import tech.esdras.waitless.queueing.domain.ErrorCode;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.QueueStatus;
import tech.esdras.waitless.queueing.domain.TicketNumber;

/** Translates HTTP into use case calls. No rules live here. */
@RestController
@RequestMapping("/api")
class QueueController {

    private final QueueCommands commands;
    private final QueueReads reads;

    QueueController(QueueCommands commands, QueueReads reads) {
        this.commands = commands;
        this.reads = reads;
    }

    record CreateQueueRequest(@Nullable @Size(max = 60) String name, @Nullable @Size(max = 1) String prefix) {}

    record CreateQueueResponse(String queueId, String code, String name, String staffKey) {}

    record TakeTicketRequest(@Nullable @Size(max = 30) String firstName) {}

    record TicketResponse(String token, String number, String queueCode) {}

    record CallNextRequest(@Nullable @Size(max = 20) String desk) {}

    record CallNextResponse(String number) {}

    // Customer side

    @PostMapping("/queues")
    @ResponseStatus(HttpStatus.CREATED)
    CreateQueueResponse create(@RequestBody CreateQueueRequest request) {
        var created = commands.createQueue(request.name(), request.prefix());
        return new CreateQueueResponse(created.queueId().toString(), created.code().value(), created.name(), created.staffKey());
    }

    @GetMapping("/queues/{code}/board")
    QueueReads.Board board(@PathVariable String code) {
        return reads.board(QueueCode.parse(code)).orElseThrow(QueueController::queueNotFound);
    }

    @PostMapping("/queues/{code}/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    TicketResponse take(@PathVariable String code, @RequestHeader(name = "Idempotency-Key", required = false) String key,
                        @RequestBody(required = false) TakeTicketRequest request) {
        var issued = commands.takeTicket(QueueCode.parse(code), key, request == null ? null : request.firstName());
        return new TicketResponse(issued.token(), issued.number().label(), issued.queueCode().value());
    }

    @GetMapping("/tickets/{token}")
    QueueReads.TicketView ticket(@PathVariable String token) {
        return reads.ticket(token).orElseThrow(() -> new DomainException(ErrorCode.TICKET_NOT_FOUND, "Ticket not found"));
    }

    @DeleteMapping("/tickets/{token}")
    ResponseEntity<Void> leave(@PathVariable String token) {
        commands.cancelByToken(token);
        return ResponseEntity.noContent().build();
    }

    // Staff side, behind the queue's staff key until accounts exist

    @GetMapping("/queues/{code}/console")
    QueueReads.Console console(@PathVariable String code, @RequestHeader(name = "X-Staff-Key", required = false) String staffKey) {
        var queueCode = staff(code, staffKey);
        return reads.console(queueCode).orElseThrow(QueueController::queueNotFound);
    }

    @PostMapping("/queues/{code}/call-next")
    ResponseEntity<CallNextResponse> callNext(@PathVariable String code,
                                              @RequestHeader(name = "X-Staff-Key", required = false) String staffKey,
                                              @RequestHeader(name = "Idempotency-Key", required = false) String key,
                                              @RequestBody(required = false) CallNextRequest request) {
        var called = commands.callNext(staff(code, staffKey), key, request == null ? null : request.desk());
        return called.map(number -> ResponseEntity.ok(new CallNextResponse(number.label())))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/queues/{code}/walk-ins")
    @ResponseStatus(HttpStatus.CREATED)
    TicketResponse walkIn(@PathVariable String code, @RequestHeader(name = "X-Staff-Key", required = false) String staffKey,
                          @RequestHeader(name = "Idempotency-Key", required = false) String key,
                          @RequestBody(required = false) TakeTicketRequest request) {
        var issued = commands.takeTicket(staff(code, staffKey), key, request == null ? null : request.firstName());
        return new TicketResponse(issued.token(), issued.number().label(), issued.queueCode().value());
    }

    @PostMapping("/queues/{code}/tickets/{number}/{action}")
    ResponseEntity<Void> change(@PathVariable String code, @PathVariable String number, @PathVariable String action,
                                @RequestHeader(name = "X-Staff-Key", required = false) String staffKey) {
        var queueCode = staff(code, staffKey);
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
    ResponseEntity<Void> status(@PathVariable String code, @PathVariable String status,
                                @RequestHeader(name = "X-Staff-Key", required = false) String staffKey) {
        var target = switch (status) {
            case "open" -> QueueStatus.OPEN;
            case "pause" -> QueueStatus.PAUSED;
            default -> QueueStatus.CLOSED;
        };
        commands.changeStatus(staff(code, staffKey), target);
        return ResponseEntity.noContent().build();
    }

    private QueueCode staff(String code, String staffKey) {
        var queueCode = QueueCode.parse(code);
        commands.requireStaff(queueCode, staffKey);
        return queueCode;
    }

    private static DomainException queueNotFound() {
        return new DomainException(ErrorCode.QUEUE_NOT_FOUND, "Unknown queue code");
    }
}
