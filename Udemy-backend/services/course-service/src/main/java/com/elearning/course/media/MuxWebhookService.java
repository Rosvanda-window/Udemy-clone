package com.elearning.course.media;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.elearning.course.course.Lecture;
import com.elearning.course.course.LectureRepository;
import com.elearning.course.course.LectureStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Applies the Mux events to lectures. Safe to run twice: the same event leaves the same result. */
@Service
@Transactional
public class MuxWebhookService {

    private static final Logger log = LoggerFactory.getLogger(MuxWebhookService.class);

    private final LectureRepository lectureRepository;

    MuxWebhookService(LectureRepository lectureRepository) {
        this.lectureRepository = lectureRepository;
    }

    @SuppressWarnings("unchecked")
    public void handle(Map<String, Object> event) {
        Object type = event.get("type");
        Object data = event.get("data");
        if (!(type instanceof String eventType) || !(data instanceof Map<?, ?> dataMap)) {
            return;
        }
        Map<String, Object> payload = (Map<String, Object>) dataMap;
        switch (eventType) {
            case "video.upload.asset_created" -> uploadAssetCreated(payload);
            case "video.asset.ready" -> assetReady(payload);
            case "video.asset.errored" -> assetErrored(payload);
            default -> log.debug("Ignoring Mux event {}", eventType);
        }
    }

    private void uploadAssetCreated(Map<String, Object> data) {
        String uploadId = text(data.get("id"));
        String assetId = text(data.get("asset_id"));
        if (uploadId == null || assetId == null) {
            return;
        }
        lectureRepository.findByMuxUploadId(uploadId).ifPresent(lecture -> {
            // The asset can become ready before this event arrives. Do not go backwards.
            if (lecture.getStatus() == LectureStatus.UPLOADING) {
                lecture.assetCreated(assetId);
            }
        });
    }

    private void assetReady(Map<String, Object> data) {
        String assetId = text(data.get("id"));
        Optional<Lecture> lecture = findLecture(assetId, text(data.get("upload_id")));
        if (lecture.isEmpty()) {
            log.warn("Mux asset {} is ready but no lecture uses it", assetId);
            return;
        }
        String playbackId = signedPlaybackId(data.get("playback_ids"));
        if (playbackId == null) {
            lecture.get().assetFailed();
            return;
        }
        double duration = data.get("duration") instanceof Number number ? number.doubleValue() : 0;
        lecture.get().assetReady(assetId, playbackId, (int) Math.round(duration));
    }

    private void assetErrored(Map<String, Object> data) {
        findLecture(text(data.get("id")), text(data.get("upload_id"))).ifPresent(Lecture::assetFailed);
    }

    private Optional<Lecture> findLecture(String assetId, String uploadId) {
        if (assetId != null) {
            Optional<Lecture> byAsset = lectureRepository.findByMuxAssetId(assetId);
            if (byAsset.isPresent()) {
                return byAsset;
            }
        }
        return uploadId == null ? Optional.empty() : lectureRepository.findByMuxUploadId(uploadId);
    }

    /** The playback id with the "signed" policy, or the first one if none says so. */
    private static String signedPlaybackId(Object playbackIds) {
        if (!(playbackIds instanceof List<?> list)) {
            return null;
        }
        String first = null;
        for (Object item : list) {
            if (item instanceof Map<?, ?> map && map.get("id") instanceof String id) {
                if ("signed".equals(map.get("policy"))) {
                    return id;
                }
                if (first == null) {
                    first = id;
                }
            }
        }
        return first;
    }

    private static String text(Object value) {
        return value instanceof String string && !string.isBlank() ? string : null;
    }
}
