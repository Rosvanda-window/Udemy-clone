package com.elearning.order.order;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record FreeEnrollRequest(@NotNull(message = "Choose a course.") UUID courseId) {
}
