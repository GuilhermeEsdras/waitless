package tech.esdras.waitless;

import java.io.IOException;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.HttpCookie;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;
import tech.esdras.waitless.identity.CapturedMail;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * A browser of one over real HTTP: keeps its cookies and sends the CSRF token it was given, like
 * the web app. Integration tests use one per person (owner, staff, stranger).
 */
public class TestBrowser {

    public record Response(int status, JsonNode body) {

        public String code() {
            return body.path("code").asString();
        }
    }

    private final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
    private final HttpClient http =
            HttpClient.newBuilder().cookieHandler(cookies).build();
    private final int port;
    private final JsonMapper json;
    private @Nullable String csrf;
    private @Nullable String email;

    public TestBrowser(int port, JsonMapper json) {
        this.port = port;
        this.json = json;
    }

    /** Signs in with the link from the captured email, as a person clicking it would. */
    public TestBrowser signIn(CapturedMail mail, String email) throws IOException, InterruptedException {
        this.email = email;
        refreshCsrf();
        post("/api/auth/magic-link", Map.of("email", email));
        var token = mail.to(email).getLast().token();
        var verified = post("/api/auth/magic-link/verify", Map.of("token", token));
        if (verified.status() != 200) {
            throw new IllegalStateException("Sign-in failed: " + verified);
        }
        refreshCsrf();
        return this;
    }

    /** The email this browser signed in with, if it did. */
    public @Nullable String email() {
        return email;
    }

    public List<String> cookieNames() {
        return cookies.getCookieStore().getCookies().stream()
                .map(HttpCookie::getName)
                .toList();
    }

    public void refreshCsrf() throws IOException, InterruptedException {
        csrf = get("/api/auth/session").body().get("csrfToken").asString();
    }

    public void forgetCsrf() {
        csrf = null;
    }

    public Response get(String path, String... headers) throws IOException, InterruptedException {
        return send(HttpRequest.newBuilder(uri(path)).GET(), headers);
    }

    public Response post(String path, Object body, String... headers) throws IOException, InterruptedException {
        return send(withBody(path, "POST", body), headers);
    }

    public Response patch(String path, Object body, String... headers) throws IOException, InterruptedException {
        return send(withBody(path, "PATCH", body), headers);
    }

    public Response delete(String path, String... headers) throws IOException, InterruptedException {
        return send(HttpRequest.newBuilder(uri(path)).DELETE(), headers);
    }

    private HttpRequest.Builder withBody(String path, String method, Object body) {
        var text = body instanceof String s ? s : json.writeValueAsString(body);
        return HttpRequest.newBuilder(uri(path))
                .header("Content-Type", "application/json")
                .method(method, HttpRequest.BodyPublishers.ofString(text));
    }

    private Response send(HttpRequest.Builder request, String... headers) throws IOException, InterruptedException {
        if (csrf != null) {
            request.header("X-XSRF-TOKEN", csrf);
        }
        for (int i = 0; i + 1 < headers.length; i += 2) {
            request.header(headers[i], headers[i + 1]);
        }
        var response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        var body = response.body().isBlank() ? json.nullNode() : json.readTree(response.body());
        return new Response(response.statusCode(), body);
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }
}
