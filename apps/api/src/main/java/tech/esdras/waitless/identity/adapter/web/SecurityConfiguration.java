package tech.esdras.waitless.identity.adapter.web;

import static org.springframework.security.config.Customizer.withDefaults;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Set;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import tech.esdras.waitless.WaitlessProperties;
import tech.esdras.waitless.audit.AuditTrail;
import tech.esdras.waitless.errors.DomainException;
import tech.esdras.waitless.errors.ErrorCode;
import tech.esdras.waitless.identity.Sessions;
import tech.esdras.waitless.identity.application.SignIn;
import tools.jackson.databind.json.JsonMapper;

/**
 * One filter chain for the whole API. Customers, TV boards and staff keys keep working without a
 * session; only account routes need one. Sessions live in PostgreSQL (Spring Session JDBC) behind
 * an HttpOnly cookie, and every state-changing session call carries a CSRF token.
 */
@Configuration(proxyBeanMethods = false)
class SecurityConfiguration {

    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");
    private static final PathPatternRequestMatcher.Builder PATHS = PathPatternRequestMatcher.withDefaults();
    /** Routes that read or change the signed-in session, and so need CSRF protection. */
    private static final RequestMatcher SESSION_ROUTES = new OrRequestMatcher(
            PATHS.matcher("/api/auth/**"),
            PATHS.matcher("/api/me/**"),
            PATHS.matcher("/api/invites/**"),
            PATHS.matcher("/api/admin/**"));

    private static final String SESSION_COOKIE = "WAITLESS_SESSION";

    @Bean
    SecurityFilterChain api(
            HttpSecurity http,
            WaitlessProperties properties,
            Sessions sessions,
            SignIn signIn,
            AuditTrail audit,
            JsonMapper json)
            throws Exception {
        var csrfTokens = new CookieCsrfTokenRepository();
        csrfTokens.setCookieName("WAITLESS_XSRF");
        csrfTokens.setHeaderName("X-XSRF-TOKEN");
        csrfTokens.setCookieCustomizer(cookie -> cookie.sameSite("Lax"));

        http.cors(withDefaults())
                .csrf(csrf -> csrf.csrfTokenRepository(csrfTokens)
                        .requireCsrfProtectionMatcher(request -> !SAFE_METHODS.contains(request.getMethod())
                                && (SESSION_ROUTES.matches(request) || sendsSessionCookie(request))))
                .authorizeHttpRequests(
                        routes -> routes.requestMatchers(PATHS.matcher("/api/me/**"), PATHS.matcher("/api/admin/**"))
                                .authenticated()
                                .anyRequest()
                                .permitAll())
                .securityContext(context -> context.securityContextRepository(sessions.repository()))
                // Nothing is saved for a later redirect: anonymous visits never create a session.
                .requestCache(cache -> cache.disable())
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .exceptionHandling(errors -> errors.authenticationEntryPoint((request, response, e) ->
                                problem(response, json, ErrorCode.NOT_SIGNED_IN, "Sign in first"))
                        .accessDeniedHandler((request, response, e) -> problem(
                                response, json, ErrorCode.REQUEST_FORBIDDEN, "Refresh the page and try again")));

        var google = properties.google();
        if (google.enabled()) {
            var registration = CommonOAuth2Provider.GOOGLE
                    .getBuilder("google")
                    .clientId(google.clientId())
                    .clientSecret(google.clientSecret())
                    .build();
            var web = properties.webUrl();
            http.oauth2Login(oauth -> oauth.clientRegistrationRepository(
                            new InMemoryClientRegistrationRepository(registration))
                    .successHandler((request, response, authentication) -> {
                        var user = (OidcUser) authentication.getPrincipal();
                        try {
                            var account = signIn.withGoogle(
                                    user.getEmail(), Boolean.TRUE.equals(user.getEmailVerified()), user.getFullName());
                            sessions.signIn(account, request, response);
                            audit.record(
                                    "ACCOUNT_SIGN_IN",
                                    account.email().value(),
                                    "oauth:google",
                                    "ACCOUNT",
                                    account.id().toString(),
                                    account.email().value(),
                                    null,
                                    request);
                            response.sendRedirect(web + "/app");
                        } catch (DomainException e) {
                            sessions.signOut(request, response, authentication);
                            response.sendRedirect(web + "/signin?error=google");
                        }
                    })
                    .failureHandler((request, response, e) -> response.sendRedirect(web + "/signin?error=google")));
        }
        return http.build();
    }

    /** No passwords anywhere. An empty user store also keeps Spring Boot from generating one. */
    @Bean
    UserDetailsService noPasswordUsers() {
        return new InMemoryUserDetailsManager();
    }

    /**
     * Staff commands also work with a session instead of a staff key. Any request that sends the
     * session cookie must then prove it comes from the web app, wherever it goes. Customers and
     * staff-key calls send no cookie, so they need no token.
     */
    private static boolean sendsSessionCookie(jakarta.servlet.http.HttpServletRequest request) {
        var cookies = request.getCookies();
        if (cookies == null) {
            return false;
        }
        for (var cookie : cookies) {
            if (SESSION_COOKIE.equals(cookie.getName())) {
                return true;
            }
        }
        return false;
    }

    private static void problem(HttpServletResponse response, JsonMapper json, ErrorCode code, String detail)
            throws IOException {
        var body = new LinkedHashMap<String, Object>();
        body.put("status", code.httpStatus());
        body.put("detail", detail);
        body.put("code", code.name());
        response.setStatus(code.httpStatus());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        json.writeValue(response.getOutputStream(), body);
    }
}
