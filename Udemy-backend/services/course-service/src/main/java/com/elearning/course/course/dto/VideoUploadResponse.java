package com.elearning.course.course.dto;

/** The browser uploads the video straight to uploadUrl (with @mux/upchunk). Mux then calls our webhook. */
public record VideoUploadResponse(String uploadId, String uploadUrl) {
}
