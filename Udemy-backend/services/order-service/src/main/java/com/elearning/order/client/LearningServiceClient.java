package com.elearning.order.client;

import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.common.web.InternalClientFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Asks learning-service if a person already owns a course. */
@Component
public class LearningServiceClient {

    public record EnrollmentCheck(boolean enrolled) {
    }

    private final RestClient http;

    LearningServiceClient(InternalClientFactory clients) {
        this.http = clients.forService("learning-service");
    }

    /** No answer means 503. We never guess, because a wrong "no" sells a course twice. */
    public boolean isEnrolled(UUID userId, UUID courseId) {
        try {
            EnrollmentCheck check = http.get()
                    .uri("/internal/enrollments/check?userId={userId}&courseId={courseId}", userId, courseId)
                    .retrieve()
                    .body(EnrollmentCheck.class);
            return check != null && check.enrolled();
        } catch (RuntimeException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "ENROLLMENT_CHECK_UNAVAILABLE",
                    "We could not check your courses. Please try again in a moment.");
        }
    }
}
