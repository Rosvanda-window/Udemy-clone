package com.elearning.course.course.dto;

import jakarta.validation.constraints.Size;

/** fileName is only shown to the instructor in the curriculum. */
public record VideoUploadRequest(@Size(max = 255) String fileName) {
}
