package com.elearning.course.client;

import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.common.web.InternalClientFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Asks learning-service if a person is enrolled in a course. */
@Component
public class LearningServiceClient {

    public record EnrollmentCheck(boolean enrolled) {
    }

    private final RestClient http;

    LearningServiceClient(InternalClientFactory clients) {
        this.http = clients.forService("learning-service");
    }

    /** If learning-service does not answer we say so (503). We never guess "yes" and never block with a wrong "no". */
    public boolean isEnrolled(UUID userId, UUID courseId) {
        try {
            EnrollmentCheck check = http.get()
                    .uri("/internal/enrollments/check?userId={userId}&courseId={courseId}", userId, courseId)
                    .retrieve()
                    .body(EnrollmentCheck.class);
            return check != null && check.enrolled();
        } catch (RuntimeException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "ENROLLMENT_CHECK_UNAVAILABLE",
                    "We could not check your enrollment. Please try again in a moment.");
        }
    }
}
