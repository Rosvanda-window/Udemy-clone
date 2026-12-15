package com.elearning.user.profile.dto;

/** What other services may show about a person (for example the instructor on a course page). No email. */
public record PublicProfileResponse(String name, String headline, String bio, String avatarUrl) {
}
