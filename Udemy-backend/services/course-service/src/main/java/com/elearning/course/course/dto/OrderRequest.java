package com.elearning.course.course.dto;

import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.NotEmpty;

/** The ids in the new order. It must contain every id once. */
public record OrderRequest(@NotEmpty(message = "Send the ids in the new order.") List<UUID> ids) {
}
