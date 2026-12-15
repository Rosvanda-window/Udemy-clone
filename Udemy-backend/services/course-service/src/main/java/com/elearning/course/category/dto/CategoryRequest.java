package com.elearning.course.category.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
        @NotBlank(message = "Enter a category name.") @Size(max = 120, message = "Name is too long.") String name
) {
}
