package com.elearning.course.course.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Used to create and to rename a section. */
public record CreateSectionRequest(
        @NotBlank(message = "Enter a section title.") @Size(max = 255, message = "Title is too long.") String title
) {
}
