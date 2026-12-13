package tech.esdras.waitless.identity;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import tech.esdras.waitless.IntegrationTest;
import tech.esdras.waitless.TestBrowser;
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
        var browser = newBrowser();
        var session = browser.get("/api/auth/session");

        assertThat(session.status()).isEqualTo(200);
        assertThat(session.body().get("account").isNull()).isTrue();
        assertThat(session.body().get("csrfToken").asString()).isNotBlank();
        assertThat(session.body().get("google").asBoolean()).isFalse();
        assertThat(browser.cookieNames())
                .as("anonymous visits get no session")
                .doesNotContain("WAITLESS_SESSION")
                .contains("WAITLESS_XSRF");
    }

    @Test
    void theEmailLinkSignsInOnceAndSignOutEndsTheSession() throws Exception {
        var email = unique("ana");
        var browser = newBrowser();
        browser.refreshCsrf();

        var requested = browser.post(
                "/api/auth/magic-link", "{\"email\":\"" + email.toUpperCase(Locale.ROOT) + "\",\"locale\":\"pt-BR\"}");
        assertThat(requested.status()).isEqualTo(202);
        var sent = mail.to(email);
        assertThat(sent).hasSize(1);
        assertThat(sent.getFirst().link()).startsWith("http://localhost:3000/waitless/signin/verify#token=");
        assertThat(sent.getFirst().language()).isEqualTo("pt-BR");
        assertThat(sent.getFirst().subject()).isEqualTo("Seu link para entrar no Waitless");

        var verified = browser.post(
                "/api/auth/magic-link/verify", "{\"token\":\"" + sent.getFirst().token() + "\"}");
        assertThat(verified.status()).isEqualTo(200);
        assertThat(verified.body().at("/account/email").asString()).isEqualTo(email);
        assertThat(browser.get("/api/auth/session").body().at("/account/email").asString())
                .isEqualTo(email);

        var again = newBrowser();
        again.refreshCsrf();
        var reused = again.post(
                "/api/auth/magic-link/verify", "{\"token\":\"" + sent.getFirst().token() + "\"}");
        assertThat(reused.status()).isEqualTo(400);
        assertThat(reused.body().get("code").asString()).isEqualTo("SIGN_IN_LINK_INVALID");

        assertThat(browser.post("/api/auth/sign-out", "").status()).isEqualTo(204);
        assertThat(browser.get("/api/auth/session").body().get("account").isNull())
                .isTrue();
    }

    @Test
    void sessionCallsWithoutTheCsrfTokenAreRefused() throws Exception {
        var browser = newBrowser();
        var refused = browser.post("/api/auth/magic-link", "{\"email\":\"" + unique("bruno") + "\"}");

        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.body().get("code").asString()).isEqualTo("REQUEST_FORBIDDEN");
    }

    @Test
    void anEmailGetsAtMostThreeLiveLinksAndUnknownAddressesLookTheSame() throws Exception {
        var email = unique("carla");
        var browser = newBrowser();
        browser.refreshCsrf();
        for (int i = 0; i < 5; i++) {
            assertThat(browser.post("/api/auth/magic-link", "{\"email\":\"" + email + "\"}")
                            .status())
                    .isEqualTo(202);
        }

        assertThat(mail.to(email)).hasSize(3);
        assertThat(jdbc.sql("select count(*) from sign_in_token where email = :e")
                        .param("e", email)
                        .query(Integer.class)
                        .single())
                .isEqualTo(3);
    }

    @Test
    void oneAddressIsOneAccountWhateverItsCasing() throws Exception {
        var email = unique("davi");
        for (var typed : new String[] {email, "  " + email.toUpperCase(Locale.ROOT) + " "}) {
            var browser = newBrowser();
            browser.refreshCsrf();
            browser.post("/api/auth/magic-link", json.writeValueAsString(java.util.Map.of("email", typed)));
            var token = mail.to(email).getLast().token();
            assertThat(browser.post("/api/auth/magic-link/verify", "{\"token\":\"" + token + "\"}")
                            .status())
                    .isEqualTo(200);
        }

        assertThat(jdbc.sql("select count(*) from account where email = :e")
                        .param("e", email)
                        .query(Integer.class)
                        .single())
                .isEqualTo(1);
    }

    @Test
    void queuesStillWorkWithoutASessionOrCsrfToken() throws Exception {
        var created = newBrowser().post("/api/queues", "{\"name\":\"Barbershop\",\"prefix\":\"B\"}");

        assertThat(created.status()).isEqualTo(201);
        assertThat(created.body().get("staffKey").asString()).isNotBlank();
    }

    private static String unique(String name) {
        return name + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }

    private TestBrowser newBrowser() {
        return new TestBrowser(port, json);
    }
}
