package com.elearning.user.profile.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.elearning.user.profile.User;

/**
 * One row of the admin users list. {@code roles} is read from Keycloak when the list is built;
 * it is empty if Keycloak did not answer.
 */
public record UserSummaryResponse(UUID id, String name, String email, String headline, Instant createdAt,
                                  List<String> roles) {

    public static UserSummaryResponse from(User user, List<String> roles) {
        return new UserSummaryResponse(user.getId(), user.getName(), user.getEmail(), user.getHeadline(),
                user.getCreatedAt(), roles);
    }
}
