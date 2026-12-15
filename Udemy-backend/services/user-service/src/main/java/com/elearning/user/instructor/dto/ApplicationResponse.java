package com.elearning.user.instructor.dto;

import java.time.Instant;
import java.util.UUID;

import com.elearning.user.instructor.ApplicationStatus;

public record ApplicationResponse(
        UUID id,
        UUID userId,
        String name,
        String email,
        String headline,
        String bio,
        String expertise,
        ApplicationStatus status,
        String reason,
        Instant createdAt
) {
}
