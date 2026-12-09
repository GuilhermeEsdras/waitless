package tech.esdras.waitless.identity;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import tech.esdras.waitless.IntegrationTest;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Sign-in by email link over real HTTP, with cookies, CSRF and sessions stored in PostgreSQL. */
@IntegrationTest
class SignInIT {

    @Value("${local.server.port}")
    int port;

    @Autowired
    CapturedMail mail;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    JsonMapper json;

    @Test
    void aVisitorWithoutASessionGetsACsrfTokenAndNoAccount() throws Exception {
        var browser = new Browser();
        var session = browser.get("/api/auth/session");

        assertThat(session.status()).isEqualTo(200);
        assertThat(session.body().get("account").isNull()).isTrue();
        assertThat(session.body().get("csrfToken").asString()).isNotBlank();
        assertThat(session.body().get("google").asBoolean()).isFalse();
        assertThat(browser.cookieNames()).as("anonymous visits get no session").doesNotContain("WAITLESS_SESSION").contains("WAITLESS_XSRF");
    }

    @Test
    void theEmailLinkSignsInOnceAndSignOutEndsTheSession() throws Exception {
        var email = unique("ana");
        var browser = new Browser();
        browser.refreshCsrf();

        var requested = browser.post("/api/auth/magic-link", "{\"email\":\"" + email.toUpperCase() + "\",\"locale\":\"pt-BR\"}");
        assertThat(requested.status()).isEqualTo(202);
        var sent = mail.to(email);
        assertThat(sent).hasSize(1);
        assertThat(sent.getFirst().link()).startsWith("http://localhost:3000/waitless/signin/verify#token=");
        assertThat(sent.getFirst().language().tag()).isEqualTo("pt-BR");

        var verified = browser.post("/api/auth/magic-link/verify", "{\"token\":\"" + sent.getFirst().token() + "\"}");
        assertThat(verified.status()).isEqualTo(200);
        assertThat(verified.body().at("/account/email").asString()).isEqualTo(email);
        assertThat(browser.get("/api/auth/session").body().at("/account/email").asString()).isEqualTo(email);

        var again = new Browser();
        again.refreshCsrf();
        var reused = again.post("/api/auth/magic-link/verify", "{\"token\":\"" + sent.getFirst().token() + "\"}");
        assertThat(reused.status()).isEqualTo(400);
        assertThat(reused.body().get("code").asString()).isEqualTo("SIGN_IN_LINK_INVALID");

        assertThat(browser.post("/api/auth/sign-out", "").status()).isEqualTo(204);
        assertThat(browser.get("/api/auth/session").body().get("account").isNull()).isTrue();
    }

    @Test
    void sessionCallsWithoutTheCsrfTokenAreRefused() throws Exception {
        var browser = new Browser();
        var refused = browser.post("/api/auth/magic-link", "{\"email\":\"" + unique("bruno") + "\"}");

        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.body().get("code").asString()).isEqualTo("REQUEST_FORBIDDEN");
    }

    @Test
    void anEmailGetsAtMostThreeLiveLinksAndUnknownAddressesLookTheSame() throws Exception {
        var email = unique("carla");
        var browser = new Browser();
        browser.refreshCsrf();
        for (int i = 0; i < 5; i++) {
            assertThat(browser.post("/api/auth/magic-link", "{\"email\":\"" + email + "\"}").status()).isEqualTo(202);
        }

        assertThat(mail.to(email)).hasSize(3);
        assertThat(jdbc.sql("select count(*) from sign_in_token where email = :e").param("e", email).query(Integer.class).single()).isEqualTo(3);
    }

    @Test
    void oneAddressIsOneAccountWhateverItsCasing() throws Exception {
        var email = unique("davi");
        for (var typed : new String[] {email, "  " + email.toUpperCase() + " "}) {
            var browser = new Browser();
            browser.refreshCsrf();
            browser.post("/api/auth/magic-link", json.writeValueAsString(java.util.Map.of("email", typed)));
            var token = mail.to(email).getLast().token();
            assertThat(browser.post("/api/auth/magic-link/verify", "{\"token\":\"" + token + "\"}").status()).isEqualTo(200);
        }

        assertThat(jdbc.sql("select count(*) from account where email = :e").param("e", email).query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    void queuesStillWorkWithoutASessionOrCsrfToken() throws Exception {
        var created = new Browser().post("/api/queues", "{\"name\":\"Barbershop\",\"prefix\":\"B\"}");

        assertThat(created.status()).isEqualTo(201);
        assertThat(created.body().get("staffKey").asString()).isNotBlank();
    }

    private static String unique(String name) {
        return name + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }

    record Response(int status, JsonNode body) {}

    /** A browser of one: keeps its cookies and sends the CSRF token it was given, like the web app. */
    class Browser {

        private final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        private final HttpClient http = HttpClient.newBuilder().cookieHandler(cookies).build();
        private @Nullable String csrf;

        java.util.List<String> cookieNames() {
            return cookies.getCookieStore().getCookies().stream().map(java.net.HttpCookie::getName).toList();
        }

        void refreshCsrf() throws IOException, InterruptedException {
            csrf = get("/api/auth/session").body().get("csrfToken").asString();
        }

        Response get(String path) throws IOException, InterruptedException {
            return send(HttpRequest.newBuilder(uri(path)).GET());
        }

        Response post(String path, String body) throws IOException, InterruptedException {
            var request = HttpRequest.newBuilder(uri(path))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body));
            if (csrf != null) {
                request.header("X-XSRF-TOKEN", csrf);
            }
            return send(request);
        }

        private Response send(HttpRequest.Builder request) throws IOException, InterruptedException {
            var response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
            var body = response.body().isBlank() ? json.nullNode() : json.readTree(response.body());
            return new Response(response.statusCode(), body);
        }

        private URI uri(String path) {
            return URI.create("http://localhost:" + port + path);
        }
    }
}
