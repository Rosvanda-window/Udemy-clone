package com.elearning.user.profile.dto;

import java.time.Instant;
import java.util.UUID;

import com.elearning.user.profile.User;

/** One row of the admin users list. Roles live in Keycloak, so they are not part of this list. */
public record UserSummaryResponse(UUID id, String name, String email, String headline, Instant createdAt) {

    public static UserSummaryResponse from(User user) {
        return new UserSummaryResponse(user.getId(), user.getName(), user.getEmail(), user.getHeadline(), user.getCreatedAt());
    }
}
