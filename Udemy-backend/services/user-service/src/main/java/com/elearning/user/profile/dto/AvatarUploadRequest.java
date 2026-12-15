package com.elearning.user.profile.dto;

import jakarta.validation.constraints.NotBlank;

public record AvatarUploadRequest(@NotBlank(message = "Choose an image type.") String contentType) {
}
