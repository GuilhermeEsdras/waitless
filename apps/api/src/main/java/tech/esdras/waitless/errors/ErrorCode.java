package tech.esdras.waitless.errors;

/** Every error the API can answer with. The web app maps each code to a translated message. */
public enum ErrorCode {
    QUEUE_NOT_FOUND(404),
    TICKET_NOT_FOUND(404),
    QUEUE_NOT_OPEN(409),
    QUEUE_FULL(409),
    ILLEGAL_TRANSITION(409),
    INVALID_INPUT(400),
    STAFF_KEY_INVALID(401),
    SIGN_IN_LINK_INVALID(400),
    NOT_SIGNED_IN(401),
    REQUEST_FORBIDDEN(403),
    NO_QUEUE_ACCESS(403),
    ROLE_FORBIDDEN(403),
    ACCOUNT_SUSPENDED(403),
    RATE_LIMITED(429),
    ORGANIZATION_NOT_FOUND(404),
    LOCATION_NOT_FOUND(404),
    QUEUE_ALREADY_CLAIMED(409),
    QUEUE_LIMIT_REACHED(409),
    INVITE_INVALID(400),
    ALREADY_MEMBER(409),
    LAST_OWNER(409),
    MEMBER_NOT_FOUND(404),
    DISPLAY_NOT_FOUND(404),
    PAIRING_CODE_INVALID(400),
    DISPLAY_LIMIT_REACHED(409);

    private final int httpStatus;

    ErrorCode(int httpStatus) {
        this.httpStatus = httpStatus;
    }

    public int httpStatus() {
        return httpStatus;
    }
}
