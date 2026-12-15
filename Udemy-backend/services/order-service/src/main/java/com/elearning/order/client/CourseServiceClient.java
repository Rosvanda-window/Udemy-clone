package com.elearning.order.client;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import com.elearning.common.error.ApiException;
import com.elearning.common.web.InternalClientFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

/** Titles, prices and owners of courses. course-service is the only place that knows them. */
@Component
public class CourseServiceClient {

    public record CourseInfo(UUID id, String slug, String title, BigDecimal price, String status,
                             UUID instructorId, String instructorName) {

        public boolean isPublished() {
            return "PUBLISHED".equals(status);
        }

        public boolean isFree() {
            return price == null || price.signum() == 0;
        }
    }

    private final RestClient http;

    CourseServiceClient(InternalClientFactory clients) {
        this.http = clients.forService("course-service");
    }

    public Optional<CourseInfo> course(UUID courseId) {
        try {
            return Optional.ofNullable(http.get().uri("/internal/courses/{id}", courseId).retrieve().body(CourseInfo.class));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        } catch (RuntimeException e) {
            throw unavailable();
        }
    }

    public List<CourseInfo> courses(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        String joined = ids.stream().map(UUID::toString).collect(Collectors.joining(","));
        try {
            List<CourseInfo> found = http.get().uri("/internal/courses?ids={ids}", joined).retrieve()
                    .body(new ParameterizedTypeReference<List<CourseInfo>>() { });
            return found == null ? List.of() : found;
        } catch (RuntimeException e) {
            throw unavailable();
        }
    }

    private static ApiException unavailable() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "COURSE_SERVICE_UNAVAILABLE",
                "We could not load the course. Please try again in a moment.");
    }
}
