package com.elearning.user.profile.dto;

/** The browser sends the file with PUT to uploadUrl (same Content-Type), then saves key with PUT /me. */
public record AvatarUploadResponse(String uploadUrl, String key, String contentType, long expiresInSeconds) {
}
