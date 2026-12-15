package com.elearning.learning.enrollment;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One learner in one course. Created when an order is paid. */
@Entity
@Table(name = "enrollments")
public class Enrollment {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "course_id", nullable = false, updatable = false)
    private UUID courseId;

    @Column(name = "last_lecture_id")
    private UUID lastLectureId;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "certificate_key")
    private String certificateKey;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** JPA needs an empty constructor. */
    protected Enrollment() {
    }

    public static Enrollment create(UUID userId, UUID courseId) {
        Enrollment enrollment = new Enrollment();
        enrollment.id = UUID.randomUUID();
        enrollment.userId = userId;
        enrollment.courseId = courseId;
        enrollment.createdAt = Instant.now();
        enrollment.updatedAt = enrollment.createdAt;
        return enrollment;
    }

    public void visit(UUID lectureId) {
        this.lastLectureId = lectureId;
        this.updatedAt = Instant.now();
    }

    /** Only the first call counts: the completion date never moves. Returns true if this call completed the course. */
    public boolean markCompleted() {
        if (completedAt != null) {
            return false;
        }
        this.completedAt = Instant.now();
        this.updatedAt = this.completedAt;
        return true;
    }

    public void attachCertificate(String key) {
        this.certificateKey = key;
        this.updatedAt = Instant.now();
    }

    public boolean isCompleted() {
        return completedAt != null;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getCourseId() {
        return courseId;
    }

    public UUID getLastLectureId() {
        return lastLectureId;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public String getCertificateKey() {
        return certificateKey;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
