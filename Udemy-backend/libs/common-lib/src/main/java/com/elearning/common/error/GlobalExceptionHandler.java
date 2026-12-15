package com.elearning.common.error;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Turns every error into a {@link ProblemDetail} with two extra properties:
 * {@code code} (stable error code for the frontend) and {@code fieldErrors} (field name → message, empty when none).
 * Registered by {@code ErrorHandlingAutoConfiguration}.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    static final String VALIDATION_MESSAGE = "Some fields are not valid. Please check them and try again.";
    static final String INTERNAL_MESSAGE = "Something went wrong on our side. Please try again later.";

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ProblemDetail> handleApiException(ApiException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(ex.getStatus(), ex.getMessage());
        problem.setProperty(ErrorCodes.CODE_PROPERTY, ex.getCode());
        problem.setProperty(ErrorCodes.FIELD_ERRORS_PROPERTY, Map.of());
        return ResponseEntity.status(ex.getStatus()).body(problem);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
        logger.error("Unexpected error", ex);
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, INTERNAL_MESSAGE);
        problem.setProperty(ErrorCodes.CODE_PROPERTY, ErrorCodes.INTERNAL_ERROR);
        problem.setProperty(ErrorCodes.FIELD_ERRORS_PROPERTY, Map.of());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(problem);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
                                                                  HttpHeaders headers,
                                                                  HttpStatusCode status,
                                                                  WebRequest request) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            String message = error.getDefaultMessage() != null ? error.getDefaultMessage() : "Invalid value";
            fieldErrors.putIfAbsent(error.getField(), message);
        }
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, VALIDATION_MESSAGE);
        problem.setTitle("Validation failed");
        problem.setProperty(ErrorCodes.CODE_PROPERTY, ErrorCodes.VALIDATION_FAILED);
        problem.setProperty(ErrorCodes.FIELD_ERRORS_PROPERTY, fieldErrors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).headers(headers).body(problem);
    }

    /** Adds {@code code} and {@code fieldErrors} to the ProblemDetail of every standard Spring MVC exception. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex,
                                                             Object body,
                                                             HttpHeaders headers,
                                                             HttpStatusCode statusCode,
                                                             WebRequest request) {
        ResponseEntity<Object> response = super.handleExceptionInternal(ex, body, headers, statusCode, request);
        if (response != null && response.getBody() instanceof ProblemDetail problem) {
            Map<String, Object> properties = problem.getProperties();
            if (properties == null || !properties.containsKey(ErrorCodes.CODE_PROPERTY)) {
                problem.setProperty(ErrorCodes.CODE_PROPERTY, codeFor(statusCode));
            }
            if (properties == null || !properties.containsKey(ErrorCodes.FIELD_ERRORS_PROPERTY)) {
                problem.setProperty(ErrorCodes.FIELD_ERRORS_PROPERTY, Map.of());
            }
        }
        return response;
    }

    static String codeFor(HttpStatusCode statusCode) {
        HttpStatus status = HttpStatus.resolve(statusCode.value());
        return status != null ? status.name() : "HTTP_" + statusCode.value();
    }
}
