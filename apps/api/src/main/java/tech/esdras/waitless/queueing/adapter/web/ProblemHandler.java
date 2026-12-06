package tech.esdras.waitless.queueing.adapter.web;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import tech.esdras.waitless.queueing.domain.DomainException;

/** Errors as RFC 9457 problem details, with a stable {@code code} the web app translates. */
@RestControllerAdvice
class ProblemHandler {

    @ExceptionHandler(DomainException.class)
    ProblemDetail domain(DomainException e) {
        var problem = ProblemDetail.forStatusAndDetail(HttpStatus.valueOf(e.code().httpStatus()), e.getMessage());
        problem.setProperty("code", e.code().name());
        return problem;
    }
}
