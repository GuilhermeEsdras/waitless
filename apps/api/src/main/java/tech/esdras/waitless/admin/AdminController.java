package tech.esdras.waitless.admin;

import io.swagger.v3.oas.annotations.Parameter;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.admin.AdminModels.AdminOverview;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.identity.AccountPrincipal;

/** Superadmin telemetry endpoints gated strictly by configured allow-listed emails. */
@RestController
@RequestMapping("/api/admin")
class AdminController {

    private final AdminAnalyticsStore store;
    private final WaitlessProperties properties;

    AdminController(AdminAnalyticsStore store, WaitlessProperties properties) {
        this.store = store;
        this.properties = properties;
    }

    @GetMapping("/overview")
    AdminOverview overview(
            @RequestParam(defaultValue = "14") int days,
            @Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal principal) {
        if (principal == null || !properties.isAdmin(principal.email())) {
            throw new DomainException(ErrorCode.ROLE_FORBIDDEN, "Superadmin access required");
        }
        return store.overview(days);
    }
}
