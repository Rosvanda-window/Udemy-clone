package com.elearning.course.course;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "lectures")
public class Lecture {

    @Id
    private UUID id;

    @Column(name = "section_id", nullable = false, updatable = false)
    private UUID sectionId;

    @Column(name = "course_id", nullable = false, updatable = false)
    private UUID courseId;

    @Column(nullable = false)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, updatable = false)
    private LectureType type;

    @Column(nullable = false)
    private int position;

    @Column(name = "free_preview", nullable = false)
    private boolean freePreview;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LectureStatus status;

    @Column(columnDefinition = "text")
    private String article;

    @Column(name = "video_name")
    private String videoName;

    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Column(name = "mux_upload_id")
    private String muxUploadId;

    @Column(name = "mux_asset_id")
    private String muxAssetId;

    @Column(name = "mux_playback_id")
    private String muxPlaybackId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** JPA needs an empty constructor. */
    protected Lecture() {
    }

    /** An article is READY when saved. A video waits (UPLOADING) until the instructor uploads a file. */
    public static Lecture create(UUID sectionId, UUID courseId, String title, LectureType type,
                                 boolean freePreview, String article, int position) {
        Lecture lecture = new Lecture();
        lecture.id = UUID.randomUUID();
        lecture.sectionId = sectionId;
        lecture.courseId = courseId;
        lecture.title = title;
        lecture.type = type;
        lecture.freePreview = freePreview;
        lecture.article = type == LectureType.ARTICLE ? article : null;
        lecture.status = type == LectureType.ARTICLE ? LectureStatus.READY : LectureStatus.UPLOADING;
        lecture.position = position;
        lecture.createdAt = Instant.now();
        lecture.updatedAt = lecture.createdAt;
        return lecture;
    }

    public void update(String title, boolean freePreview, String article) {
        this.title = title;
        this.freePreview = freePreview;
        if (type == LectureType.ARTICLE) {
            this.article = article;
        }
        touch();
    }

    public void moveTo(int position) {
        this.position = position;
        touch();
    }

    // ---- video states (driven by the instructor's upload and the Mux webhooks) ----

    public void startUpload(String muxUploadId, String videoName) {
        this.muxUploadId = muxUploadId;
        this.videoName = videoName;
        this.muxAssetId = null;
        this.muxPlaybackId = null;
        this.durationSeconds = 0;
        this.status = LectureStatus.UPLOADING;
        touch();
    }

    public void assetCreated(String muxAssetId) {
        this.muxAssetId = muxAssetId;
        this.status = LectureStatus.PROCESSING;
        touch();
    }

    public void assetReady(String muxAssetId, String muxPlaybackId, int durationSeconds) {
        this.muxAssetId = muxAssetId;
        this.muxPlaybackId = muxPlaybackId;
        this.durationSeconds = durationSeconds;
        this.status = LectureStatus.READY;
        touch();
    }

    public void assetFailed() {
        this.status = LectureStatus.ERROR;
        touch();
    }

    private void touch() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getSectionId() {
        return sectionId;
    }

    public UUID getCourseId() {
        return courseId;
    }

    public String getTitle() {
        return title;
    }

    public LectureType getType() {
        return type;
    }

    public int getPosition() {
        return position;
    }

    public boolean isFreePreview() {
        return freePreview;
    }

    public LectureStatus getStatus() {
        return status;
    }

    public String getArticle() {
        return article;
    }

    public String getVideoName() {
        return videoName;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public String getMuxUploadId() {
        return muxUploadId;
    }

    public String getMuxAssetId() {
        return muxAssetId;
    }

    public String getMuxPlaybackId() {
        return muxPlaybackId;
    }
}
