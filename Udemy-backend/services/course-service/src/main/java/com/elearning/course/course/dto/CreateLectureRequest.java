package com.elearning.course.course.dto;

import com.elearning.course.course.LectureType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** article is the text of an ARTICLE lecture (required for it, ignored for VIDEO). */
public record CreateLectureRequest(
        @NotBlank(message = "Enter a lecture title.") @Size(max = 255, message = "Title is too long.") String title,
        @NotNull(message = "Choose VIDEO or ARTICLE.") LectureType type,
        boolean freePreview,
        @Size(max = 100000, message = "The article is too long.") String article
) {
}
