package tech.esdras.waitless.admin;

import org.jspecify.annotations.Nullable;

/**
 * Strips query parameters, fragments, and sensitive per-ticket/queue tokens before saving a page
 * view so no secret links ever reach {@code analytics.page_visit}.
 */
final class PathNormalizer {

    private static final String BASE_PATH = "/waitless";
    private static final int MAX_PATH_LENGTH = 120;

    private PathNormalizer() {}

    static @Nullable String normalize(@Nullable String rawPath) {
        if (rawPath == null || rawPath.isBlank()) {
            return null;
        }
        var path = rawPath.trim();
        var query = path.indexOf('?');
        if (query >= 0) path = path.substring(0, query);
        var hash = path.indexOf('#');
        if (hash >= 0) path = path.substring(0, hash);

        if (path.equals(BASE_PATH) || path.equals(BASE_PATH + "/")) {
            path = "/";
        } else if (path.startsWith(BASE_PATH + "/")) {
            path = path.substring(BASE_PATH.length());
        }
        if (!path.startsWith("/")) {
            path = "/" + path;
        }
        if (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }

        if (path.equals("/admin") || path.startsWith("/admin/")) {
            return null;
        }
        if (path.startsWith("/t/")) return "/t/:token";
        if (path.startsWith("/join/")) return "/join/:code";
        if (path.startsWith("/console/")) return "/console/:code";
        if (path.startsWith("/display/")) return "/display/:code";
        if (path.startsWith("/poster/")) return "/poster/:code";

        return path.length() > MAX_PATH_LENGTH ? path.substring(0, MAX_PATH_LENGTH) : path;
    }
}
