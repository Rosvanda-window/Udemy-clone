package com.elearning.user.instructor;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "instructor_applications")
public class InstructorApplication {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false)
    private String headline;

    @Column(nullable = false, columnDefinition = "text")
    private String bio;

    @Column(nullable = false, columnDefinition = "text")
    private String expertise;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApplicationStatus status;

    @Column(columnDefinition = "text")
    private String reason;

    @Column(name = "reviewed_by")
    private UUID reviewedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    /** JPA needs an empty constructor. */
    protected InstructorApplication() {
    }

    public static InstructorApplication create(UUID userId, String headline, String bio, String expertise) {
        InstructorApplication application = new InstructorApplication();
        application.id = UUID.randomUUID();
        application.userId = userId;
        application.headline = headline;
        application.bio = bio;
        application.expertise = expertise;
        application.status = ApplicationStatus.PENDING;
        application.createdAt = Instant.now();
        application.updatedAt = application.createdAt;
        return application;
    }

    public void approve(UUID adminId) {
        review(ApplicationStatus.APPROVED, adminId, null);
    }

    public void reject(UUID adminId, String reason) {
        review(ApplicationStatus.REJECTED, adminId, reason);
    }

    private void review(ApplicationStatus newStatus, UUID adminId, String newReason) {
        this.status = newStatus;
        this.reviewedBy = adminId;
        this.reason = newReason;
        this.reviewedAt = Instant.now();
        this.updatedAt = this.reviewedAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getHeadline() {
        return headline;
    }

    public String getBio() {
        return bio;
    }

    public String getExpertise() {
        return expertise;
    }

    public ApplicationStatus getStatus() {
        return status;
    }

    public String getReason() {
        return reason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
