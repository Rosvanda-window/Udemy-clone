package com.elearning.learning.enrollment;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A lecture the learner marked as done. */
@Entity
@Table(name = "lecture_completions")
public class LectureCompletion {

    @Id
    private UUID id;

    @Column(name = "enrollment_id", nullable = false, updatable = false)
    private UUID enrollmentId;

    @Column(name = "lecture_id", nullable = false, updatable = false)
    private UUID lectureId;

    @Column(name = "completed_at", nullable = false, updatable = false)
    private Instant completedAt;

    protected LectureCompletion() {
    }

    public static LectureCompletion of(UUID enrollmentId, UUID lectureId) {
        LectureCompletion completion = new LectureCompletion();
        completion.id = UUID.randomUUID();
        completion.enrollmentId = enrollmentId;
        completion.lectureId = lectureId;
        completion.completedAt = Instant.now();
        return completion;
    }

    public UUID getLectureId() {
        return lectureId;
    }
}
