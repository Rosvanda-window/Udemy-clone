package com.elearning.user.profile.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * PUT body. Name, headline and bio are replaced.
 * avatarKey: null keeps the current avatar, an empty string removes it,
 * and a key from the avatar-upload endpoint sets a new one.
 */
public record UpdateProfileRequest(
        @NotBlank(message = "Enter your name.") @Size(max = 255, message = "Name is too long.") String name,
        @Size(max = 255, message = "Headline is too long.") String headline,
        @Size(max = 5000, message = "Bio is too long.") String bio,
        @Size(max = 500) String avatarKey
) {
}
