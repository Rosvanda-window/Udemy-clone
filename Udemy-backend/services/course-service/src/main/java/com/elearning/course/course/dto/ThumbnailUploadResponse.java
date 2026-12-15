package com.elearning.course.course.dto;

/** The browser sends the file with PUT to uploadUrl (same Content-Type), then saves key in the course. */
public record ThumbnailUploadResponse(String uploadUrl, String key, String contentType, long expiresInSeconds) {
}
