package com.elearning.user.instructor.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ApplyRequest(
        @NotBlank(message = "Enter a headline.") @Size(max = 255, message = "Headline is too long.") String headline,
        @NotBlank(message = "Tell us about yourself.") @Size(max = 5000, message = "Bio is too long.") String bio,
        @NotBlank(message = "Tell us what you can teach.") @Size(max = 5000, message = "Expertise is too long.") String expertise
) {
}
