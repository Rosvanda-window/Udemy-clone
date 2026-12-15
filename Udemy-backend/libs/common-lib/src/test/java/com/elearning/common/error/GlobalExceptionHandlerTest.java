package com.elearning.common.error;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.Method;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.context.request.ServletWebRequest;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void apiExceptionBecomesProblemDetailWithCode() {
        ResponseEntity<ProblemDetail> response =
                handler.handleApiException(ApiException.conflict("COURSE_ALREADY_OWNED", "You already own this course."));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        ProblemDetail body = response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.getStatus()).isEqualTo(409);
        assertThat(body.getDetail()).isEqualTo("You already own this course.");
        assertThat(body.getProperties()).containsEntry("code", "COURSE_ALREADY_OWNED");
        assertThat(body.getProperties()).containsEntry("fieldErrors", Map.of());
    }

    @Test
    void validationErrorsBecomeFieldErrors() throws Exception {
        BeanPropertyBindingResult bindingResult = new BeanPropertyBindingResult(new SampleRequest(), "request");
        bindingResult.addError(new FieldError("request", "email", "Enter a valid email address."));
        bindingResult.addError(new FieldError("request", "title", "Title is required."));
        Method method = SampleController.class.getDeclaredMethod("create", SampleRequest.class);
        MethodArgumentNotValidException ex =
                new MethodArgumentNotValidException(new MethodParameter(method, 0), bindingResult);

        ResponseEntity<Object> response = handler.handleMethodArgumentNotValid(
                ex, new HttpHeaders(), HttpStatus.BAD_REQUEST, webRequest());

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).isInstanceOf(ProblemDetail.class);
        ProblemDetail body = (ProblemDetail) response.getBody();
        assertThat(body.getProperties()).containsEntry("code", "VALIDATION_FAILED");
        assertThat(body.getProperties()).containsEntry("fieldErrors",
                Map.of("email", "Enter a valid email address.", "title", "Title is required."));
    }

    @Test
    void standardSpringExceptionsGetACodeFromTheStatus() throws Exception {
        ResponseEntity<Object> response = handler.handleException(
                new HttpRequestMethodNotSupportedException("DELETE"), webRequest());

        assertThat(response).isNotNull();
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.METHOD_NOT_ALLOWED);
        ProblemDetail body = (ProblemDetail) response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.getProperties()).containsEntry("code", "METHOD_NOT_ALLOWED");
        assertThat(body.getProperties()).containsEntry("fieldErrors", Map.of());
    }

    @Test
    void unexpectedExceptionsDoNotLeakDetails() {
        ResponseEntity<ProblemDetail> response = handler.handleUnexpected(new IllegalStateException("db password wrong"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        ProblemDetail body = response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.getDetail()).doesNotContain("password");
        assertThat(body.getProperties()).containsEntry("code", "INTERNAL_ERROR");
    }

    private static ServletWebRequest webRequest() {
        return new ServletWebRequest(new MockHttpServletRequest());
    }

    static class SampleRequest {
        public String email;
        public String title;
    }

    static class SampleController {
        void create(SampleRequest request) {
        }
    }
}
