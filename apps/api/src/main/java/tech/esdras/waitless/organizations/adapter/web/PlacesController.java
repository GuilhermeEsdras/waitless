package tech.esdras.waitless.organizations.adapter.web;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.audit.AuditTrail;
import tech.esdras.waitless.identity.AccountPrincipal;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.application.Places;
import tech.esdras.waitless.organizations.domain.Location;

/** The signed-in owner's business: organizations and their locations. Every route needs a session. */
@RestController
@RequestMapping("/api/me")
class PlacesController {

    private final Places places;
    private final AuditTrail audit;

    PlacesController(Places places, AuditTrail audit) {
        this.places = places;
        this.audit = audit;
    }

    record CreateOrganizationRequest(
            @Size(max = 60) String name,
            @Nullable @Size(max = 60) String locationName,
            @Nullable @Size(max = 64) String timeZone,
            @Nullable @Size(max = 8) String language) {}

    record RenameRequest(@Size(max = 60) String name) {}

    record LocationRequest(
            @Nullable @Size(max = 60) String name,
            @Nullable @Size(max = 64) String timeZone,
            @Nullable @Size(max = 8) String language) {}

    record MembershipView(String id, String name, Role role) {}

    record LocationView(String id, String name, String timeZone, String language) {}

    record OrganizationView(String id, String name, Role role, List<LocationView> locations) {}

    @GetMapping("/organizations")
    List<MembershipView> mine(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me) {
        return places.mine(me.accountId()).stream()
                .map(m -> new MembershipView(m.organizationId().toString(), m.organizationName(), m.role()))
                .toList();
    }

    @PostMapping("/organizations")
    @ResponseStatus(HttpStatus.CREATED)
    OrganizationView create(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @RequestBody CreateOrganizationRequest request,
            HttpServletRequest httpRequest) {
        var created = view(places.create(
                me.accountId(), request.name(), request.locationName(), request.timeZone(), request.language()));
        audit.record(
                "ORG_CREATED", me.email(), "web:/app", "ORGANIZATION", created.id(), created.name(), null, httpRequest);
        return created;
    }

    @GetMapping("/organizations/{id}")
    OrganizationView detail(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me, @PathVariable UUID id) {
        return view(places.detail(me.accountId(), id));
    }

    @PatchMapping("/organizations/{id}")
    OrganizationView rename(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @RequestBody RenameRequest request) {
        return view(places.rename(me.accountId(), id, request.name()));
    }

    @PostMapping("/organizations/{id}/locations")
    @ResponseStatus(HttpStatus.CREATED)
    LocationView addLocation(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @RequestBody LocationRequest request) {
        return view(places.addLocation(me.accountId(), id, request.name(), request.timeZone(), request.language()));
    }

    @PatchMapping("/locations/{id}")
    LocationView updateLocation(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @RequestBody LocationRequest request) {
        return view(places.updateLocation(me.accountId(), id, request.name(), request.timeZone(), request.language()));
    }

    private static OrganizationView view(Places.Detail detail) {
        return new OrganizationView(
                detail.organization().id().toString(),
                detail.organization().name(),
                detail.role(),
                detail.locations().stream().map(PlacesController::view).toList());
    }

    private static LocationView view(Location location) {
        return new LocationView(
                location.id().toString(), location.name(), location.timeZone().getId(), location.language());
    }
}
