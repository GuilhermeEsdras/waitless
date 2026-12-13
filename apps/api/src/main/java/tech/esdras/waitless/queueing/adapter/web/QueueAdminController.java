package tech.esdras.waitless.queueing.adapter.web;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.audit.AuditTrail;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.identity.AccountPrincipal;
import tech.esdras.waitless.queueing.application.QueueAdmin;
import tech.esdras.waitless.queueing.application.QueueReads;
import tech.esdras.waitless.queueing.domain.QueueCode;
import tech.esdras.waitless.queueing.domain.TicketStatus;

/** Queues on the owner's dashboard. Every route needs a session and a member of the organization. */
@RestController
@RequestMapping("/api/me")
class QueueAdminController {

    private final QueueAdmin admin;
    private final AuditTrail audit;

    QueueAdminController(QueueAdmin admin, AuditTrail audit) {
        this.admin = admin;
        this.audit = audit;
    }

    record NewQueueRequest(
            @Size(max = 60) String name,
            @Nullable @Size(max = 1) String prefix) {}

    record UpdateQueueRequest(
            @Nullable @Size(max = 60) String name,
            @Nullable @Size(max = 20) List<@Size(max = 20) String> desks) {}

    record ClaimRequest(
            @Size(max = 6) String code, @Size(max = 64) String staffKey, String locationId) {}

    record DeviceQueue(
            @Size(max = 6) String code, @Size(max = 64) String staffKey) {}

    record ClaimableRequest(@Size(max = 20) List<DeviceQueue> queues) {}

    @GetMapping("/organizations/{id}/queues")
    List<QueueReads.QueueSummary> queues(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me, @PathVariable UUID id) {
        return admin.queues(me.accountId(), id);
    }

    @GetMapping("/organizations/{id}/activity")
    List<QueueReads.ActivityItem> activity(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @RequestParam(required = false) @Nullable String queue,
            @RequestParam(required = false) @Nullable TicketStatus status,
            @RequestParam(required = false) @Nullable Instant before) {
        var code = queue == null || queue.isBlank() ? null : QueueCode.parse(queue);
        return admin.recentActivity(me.accountId(), id, new QueueReads.ActivityFilter(code, status, before));
    }

    @GetMapping("/organizations/{id}/days")
    List<QueueReads.DaySummary> days(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @RequestParam(defaultValue = "7") int days) {
        return admin.days(me.accountId(), id, days);
    }

    @PostMapping("/locations/{id}/queues")
    @ResponseStatus(HttpStatus.CREATED)
    QueueReads.QueueSummary create(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @RequestBody NewQueueRequest request,
            HttpServletRequest httpRequest) {
        var created = admin.create(me.accountId(), id, request.name(), request.prefix());
        audit.record(
                "QUEUE_CREATED",
                me.email(),
                "web:/app",
                "QUEUE",
                created.code(),
                created.name(),
                "location=" + id,
                httpRequest);
        return created;
    }

    @PatchMapping("/queues/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void update(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable String code,
            @RequestBody UpdateQueueRequest request) {
        admin.update(me.accountId(), QueueCode.parse(code), request.name(), request.desks());
    }

    @DeleteMapping("/queues/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void archive(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable String code,
            HttpServletRequest httpRequest) {
        admin.archive(me.accountId(), QueueCode.parse(code));
        audit.record(
                "QUEUE_ARCHIVED",
                me.email(),
                "web:/app",
                "QUEUE",
                QueueCode.parse(code).value(),
                null,
                null,
                httpRequest);
    }

    /** Moves a queue made at /new into one of the caller's locations. The staff key proves it is theirs. */
    @PostMapping("/queues/claim")
    QueueReads.QueueSummary claim(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me, @RequestBody ClaimRequest request) {
        return admin.claim(
                me.accountId(), QueueCode.parse(request.code()), request.staffKey(), parseId(request.locationId()));
    }

    /** Of the staff keys this device holds, the queues that no business has claimed yet. */
    @PostMapping("/queues/claimable")
    List<QueueAdmin.Claimable> claimable(@RequestBody ClaimableRequest request) {
        var keys = new LinkedHashMap<String, String>();
        if (request.queues() != null) {
            request.queues().forEach(queue -> keys.put(queue.code(), queue.staffKey()));
        }
        return admin.claimable(keys);
    }

    private static UUID parseId(String raw) {
        try {
            return UUID.fromString(raw);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new DomainException(ErrorCode.LOCATION_NOT_FOUND, "Location not found");
        }
    }
}
