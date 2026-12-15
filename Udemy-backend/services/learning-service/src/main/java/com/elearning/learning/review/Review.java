package com.elearning.learning.review;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One review per learner per course. The learner can edit it. */
@Entity
@Table(name = "reviews")
public class Review {

    @Id
    private UUID id;

    @Column(name = "course_id", nullable = false, updatable = false)
    private UUID courseId;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "author_name", nullable = false)
    private String authorName;

    @Column(nullable = false)
    private int rating;

    @Column(nullable = false)
    private String text;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Review() {
    }

    public static Review create(UUID courseId, UUID userId, String authorName, int rating, String text) {
        Review review = new Review();
        review.id = UUID.randomUUID();
        review.courseId = courseId;
        review.userId = userId;
        review.authorName = authorName;
        review.rating = rating;
        review.text = text;
        review.createdAt = Instant.now();
        review.updatedAt = review.createdAt;
        return review;
    }

    public void edit(String authorName, int rating, String text) {
        this.authorName = authorName;
        this.rating = rating;
        this.text = text;
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getCourseId() {
        return courseId;
    }

    public String getAuthorName() {
        return authorName;
    }

    public int getRating() {
        return rating;
    }

    public String getText() {
        return text;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
