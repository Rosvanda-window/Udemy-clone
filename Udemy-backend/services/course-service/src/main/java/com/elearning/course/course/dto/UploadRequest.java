package com.elearning.course.course.dto;

import jakarta.validation.constraints.NotBlank;

/** contentType for a thumbnail (image/png, image/jpeg, image/webp). */
public record UploadRequest(@NotBlank(message = "Choose a file type.") String contentType) {
}
