package tech.esdras.waitless.audit;

import jakarta.servlet.http.HttpServletRequest;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The address a request really came from. Anyone can send {@code X-Forwarded-For}, and proxies only append to
 * it, so behind a proxy that overwrites its own header with the real address, that header wins.
 */
@Component
public class ClientAddress {

    private final String trustedHeader;

    ClientAddress(@Value("${waitless.client-address-header:}") String trustedHeader) {
        this.trustedHeader = trustedHeader;
    }

    public @Nullable String of(HttpServletRequest request) {
        String trusted = trustedHeader.isBlank() ? null : request.getHeader(trustedHeader);
        String address = trusted == null || trusted.isBlank() ? request.getRemoteAddr() : trusted;
        return address == null || address.isBlank() ? null : address.trim();
    }
}
