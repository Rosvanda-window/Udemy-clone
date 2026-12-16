package com.elearning.course.media;

import java.util.Optional;

/** The part of Mux that this service needs. A fake can replace it in tests. */
public interface MuxClient {

    /** Creates a direct upload (signed playback). The browser sends the video to {@code uploadUrl}. */
    DirectUpload createDirectUpload();

    /**
     * Asks Mux where an upload stands. This does the same job as the webhook, for a server that Mux cannot reach
     * (local development) or a webhook that got lost. Empty when Mux cannot be asked.
     */
    default Optional<UploadState> checkUpload(String uploadId) {
        return Optional.empty();
    }

    record DirectUpload(String uploadId, String uploadUrl) {
    }

    /**
     * {@code assetId} is null until Mux has made the asset from the upload. {@code assetStatus} is Mux's word:
     * "preparing", "ready" or "errored" (null while there is no asset). {@code failed} is true when the upload
     * itself failed, was cancelled or timed out.
     */
    record UploadState(String assetId, String assetStatus, String playbackId, int durationSeconds, boolean failed) {
    }
}
