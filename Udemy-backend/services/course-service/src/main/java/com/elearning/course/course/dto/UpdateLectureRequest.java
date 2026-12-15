package com.elearning.course.course.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** The type of a lecture cannot change. */
public record UpdateLectureRequest(
        @NotBlank(message = "Enter a lecture title.") @Size(max = 255, message = "Title is too long.") String title,
        boolean freePreview,
        @Size(max = 100000, message = "The article is too long.") String article
) {
}
