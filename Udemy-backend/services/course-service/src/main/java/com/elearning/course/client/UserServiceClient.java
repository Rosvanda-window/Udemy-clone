package com.elearning.course.client;

import java.util.Optional;
import java.util.UUID;

import com.elearning.common.web.InternalClientFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Asks user-service for the public profile of an instructor. If it is down, the course page still works. */
@Component
public class UserServiceClient {

    private static final Logger log = LoggerFactory.getLogger(UserServiceClient.class);

    public record PublicProfile(String name, String headline, String bio, String avatarUrl) {
    }

    private final RestClient http;

    UserServiceClient(InternalClientFactory clients) {
        this.http = clients.forService("user-service");
    }

    public Optional<PublicProfile> publicProfile(UUID userId) {
        try {
            return Optional.ofNullable(http.get()
                    .uri("/internal/users/{id}/public-profile", userId)
                    .retrieve()
                    .body(PublicProfile.class));
        } catch (RuntimeException e) {
            // RestClientException (HTTP error, timeout) or IllegalStateException (no instance registered in Eureka).
            log.warn("Could not load the profile of user {}: {}", userId, e.getMessage());
            return Optional.empty();
        }
    }
}
