package com.elearning.course.media;

/** The part of Mux that this service needs. A fake can replace it in tests. */
public interface MuxClient {

    /** Creates a direct upload (signed playback). The browser sends the video to {@code uploadUrl}. */
    DirectUpload createDirectUpload();

    record DirectUpload(String uploadId, String uploadUrl) {
    }
}
