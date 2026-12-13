package tech.esdras.waitless.organizations.adapter.web;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.constraints.Size;
import java.time.Instant;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.identity.AccountPrincipal;
import tech.esdras.waitless.identity.Sessions;
import tech.esdras.waitless.organizations.Role;
import tech.esdras.waitless.organizations.application.Team;

/**
 * The team: members, roles and invites. Accepting an invite needs no session: the link proves the
 * email address, so it signs that account in.
 */
@RestController
class TeamController {

    private final Team team;
    private final Sessions sessions;

    TeamController(Team team, Sessions sessions) {
        this.team = team;
        this.sessions = sessions;
    }

    record MemberView(
            String accountId, String email, @Nullable String name, Role role, Instant since, boolean you) {}

    record InviteView(String id, String email, Role role, Instant expiresAt) {}

    record TeamView(Role role, List<MemberView> members, List<InviteView> invites) {}

    record InviteRequest(
            @Size(max = 254) String email,
            Role role,
            @Nullable @Size(max = 8) String locale) {}

    record RoleRequest(Role role) {}

    record InviteToken(@Size(max = 100) String token) {}

    record InvitePreview(
            String organizationName,
            String email,
            Role role,
            @Nullable String invitedBy) {}

    record AcceptedInvite(String organizationId) {}

    @GetMapping("/api/me/organizations/{id}/team")
    TeamView team(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me, @PathVariable UUID id) {
        var view = team.view(me.accountId(), id);
        return new TeamView(
                view.role(),
                view.members().stream()
                        .map(m -> new MemberView(
                                m.accountId().toString(), m.email(), m.name(), m.role(), m.since(), m.you()))
                        .toList(),
                view.invites().stream().map(TeamController::view).toList());
    }

    /** Emails an invite link. Owners invite any role, managers invite staff. */
    @PostMapping("/api/me/organizations/{id}/invites")
    @ResponseStatus(HttpStatus.CREATED)
    InviteView invite(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @RequestBody InviteRequest request) {
        return view(team.invite(me.accountId(), id, request.email(), request.role(), request.locale()));
    }

    @DeleteMapping("/api/me/invites/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revoke(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me, @PathVariable UUID id) {
        team.revoke(me.accountId(), id);
    }

    @PatchMapping("/api/me/organizations/{id}/members/{accountId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changeRole(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @PathVariable UUID accountId,
            @RequestBody RoleRequest request) {
        team.changeRole(me.accountId(), id, accountId, request.role());
    }

    /** Removes a member, or leaves the business when it is the caller. */
    @DeleteMapping("/api/me/organizations/{id}/members/{accountId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal me,
            @PathVariable UUID id,
            @PathVariable UUID accountId) {
        team.remove(me.accountId(), id, accountId);
    }

    /** What the invite says, without using it. The secret goes in the body, never in a URL. */
    @PostMapping("/api/invites/preview")
    InvitePreview preview(@RequestBody InviteToken request) {
        var preview = team.preview(request.token());
        return new InvitePreview(preview.organizationName(), preview.email(), preview.role(), preview.invitedBy());
    }

    /** Joins the business and signs in as the invited email, replacing any other session on this browser. */
    @PostMapping("/api/invites/accept")
    AcceptedInvite accept(
            @RequestBody InviteToken request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        var accepted = team.accept(request.token());
        sessions.signIn(accepted.accountId(), httpRequest, httpResponse);
        return new AcceptedInvite(accepted.organizationId().toString());
    }

    private static InviteView view(Team.InviteView invite) {
        return new InviteView(invite.id().toString(), invite.email(), invite.role(), invite.expiresAt());
    }
}
