package com.elearning.user.profile.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.elearning.user.profile.User;

/** What the API returns. We never return the entity itself. */
public record UserProfileResponse(
        UUID id,
        String email,
        String name,
        String headline,
        String bio,
        String avatarUrl,
        List<String> roles,
        Instant createdAt
) {

    public static UserProfileResponse from(User user, List<String> roles, String avatarUrl) {
        return new UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getHeadline(),
                user.getBio(),
                avatarUrl,
                roles,
                user.getCreatedAt());
    }
}
