package com.elearning.course.course;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.elearning.course.category.Category;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

@Entity
@Table(name = "courses")
public class Course {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, updatable = false)
    private String slug;

    @Column(name = "instructor_id", nullable = false, updatable = false)
    private UUID instructorId;

    @Column(name = "instructor_name", nullable = false)
    private String instructorName;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false)
    private String title;

    private String subtitle;

    @Column(columnDefinition = "text")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CourseLevel level;

    @Column(nullable = false)
    private String language;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "course_learning_points", joinColumns = @JoinColumn(name = "course_id"))
    @OrderColumn(name = "position")
    @Column(name = "text", nullable = false, length = 500)
    private List<String> learningPoints = new ArrayList<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "course_requirements", joinColumns = @JoinColumn(name = "course_id"))
    @OrderColumn(name = "position")
    @Column(name = "text", nullable = false, length = 500)
    private List<String> requirements = new ArrayList<>();

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;

    @Column(name = "thumbnail_key")
    private String thumbnailKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CourseStatus status;

    @Column(name = "rejection_reason", columnDefinition = "text")
    private String rejectionReason;

    @Column(name = "student_count", nullable = false)
    private int studentCount;

    @Column(name = "rating_count", nullable = false)
    private int ratingCount;

    @Column(name = "rating_average", nullable = false, precision = 3, scale = 2)
    private BigDecimal ratingAverage = BigDecimal.ZERO;

    @Column(name = "star1_count", nullable = false)
    private int star1Count;

    @Column(name = "star2_count", nullable = false)
    private int star2Count;

    @Column(name = "star3_count", nullable = false)
    private int star3Count;

    @Column(name = "star4_count", nullable = false)
    private int star4Count;

    @Column(name = "star5_count", nullable = false)
    private int star5Count;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** JPA needs an empty constructor. */
    protected Course() {
    }

    public static Course create(String slug, UUID instructorId, String instructorName, String title) {
        Course course = new Course();
        course.id = UUID.randomUUID();
        course.slug = slug;
        course.instructorId = instructorId;
        course.instructorName = instructorName;
        course.title = title;
        course.level = CourseLevel.ALL_LEVELS;
        course.language = "English";
        course.status = CourseStatus.DRAFT;
        course.createdAt = Instant.now();
        course.updatedAt = course.createdAt;
        return course;
    }

    // ---- editing (the slug never changes) ----

    public void updateDetails(String title, String subtitle, String description, Category category,
                              CourseLevel level, String language, BigDecimal price,
                              List<String> learningPoints, List<String> requirements) {
        this.title = title;
        this.subtitle = subtitle;
        this.description = description;
        this.category = category;
        this.level = level;
        this.language = language;
        this.price = price.setScale(2, RoundingMode.HALF_UP);
        this.learningPoints.clear();
        this.learningPoints.addAll(learningPoints);
        this.requirements.clear();
        this.requirements.addAll(requirements);
        touch();
    }

    public void changeThumbnail(String thumbnailKey) {
        this.thumbnailKey = thumbnailKey;
        touch();
    }

    public void changeInstructorName(String instructorName) {
        this.instructorName = instructorName;
        touch();
    }

    // ---- review flow ----

    public void submitForReview() {
        this.status = CourseStatus.IN_REVIEW;
        this.rejectionReason = null;
        touch();
    }

    public void approve() {
        this.status = CourseStatus.PUBLISHED;
        this.rejectionReason = null;
        this.publishedAt = Instant.now();
        touch();
    }

    public void reject(String reason) {
        this.status = CourseStatus.REJECTED;
        this.rejectionReason = reason;
        touch();
    }

    public void unpublish() {
        this.status = CourseStatus.UNPUBLISHED;
        touch();
    }

    /** Back to PUBLISHED after an unpublish. No new review is needed. */
    public void republish() {
        this.status = CourseStatus.PUBLISHED;
        touch();
    }

    // ---- numbers kept from events ----

    public void addRating(int stars) {
        changeStarCount(stars, 1);
        this.ratingCount++;
        recalculateAverage();
    }

    public void replaceRating(int previousStars, int newStars) {
        changeStarCount(previousStars, -1);
        changeStarCount(newStars, 1);
        recalculateAverage();
    }

    private void changeStarCount(int stars, int delta) {
        switch (stars) {
            case 1 -> star1Count = Math.max(0, star1Count + delta);
            case 2 -> star2Count = Math.max(0, star2Count + delta);
            case 3 -> star3Count = Math.max(0, star3Count + delta);
            case 4 -> star4Count = Math.max(0, star4Count + delta);
            case 5 -> star5Count = Math.max(0, star5Count + delta);
            default -> throw new IllegalArgumentException("Rating must be 1 to 5: " + stars);
        }
    }

    private void recalculateAverage() {
        int total = star1Count + star2Count + star3Count + star4Count + star5Count;
        if (total == 0) {
            this.ratingAverage = BigDecimal.ZERO;
        } else {
            long sum = star1Count + 2L * star2Count + 3L * star3Count + 4L * star4Count + 5L * star5Count;
            this.ratingAverage = BigDecimal.valueOf(sum).divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);
        }
        this.ratingCount = total;
        touch();
    }

    /** Share of reviews per star as percentages. Index 0 = 5 stars, index 4 = 1 star. */
    public int[] ratingBreakdownPercent() {
        int total = star1Count + star2Count + star3Count + star4Count + star5Count;
        int[] counts = {star5Count, star4Count, star3Count, star2Count, star1Count};
        int[] percent = new int[5];
        if (total > 0) {
            for (int i = 0; i < 5; i++) {
                percent[i] = (int) Math.round(counts[i] * 100.0 / total);
            }
        }
        return percent;
    }

    public boolean isFree() {
        return price.signum() == 0;
    }

    private void touch() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getSlug() {
        return slug;
    }

    public UUID getInstructorId() {
        return instructorId;
    }

    public String getInstructorName() {
        return instructorName;
    }

    public Category getCategory() {
        return category;
    }

    public String getTitle() {
        return title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public String getDescription() {
        return description;
    }

    public CourseLevel getLevel() {
        return level;
    }

    public String getLanguage() {
        return language;
    }

    public List<String> getLearningPoints() {
        return learningPoints;
    }

    public List<String> getRequirements() {
        return requirements;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public String getThumbnailKey() {
        return thumbnailKey;
    }

    public CourseStatus getStatus() {
        return status;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public int getStudentCount() {
        return studentCount;
    }

    public int getRatingCount() {
        return ratingCount;
    }

    public BigDecimal getRatingAverage() {
        return ratingAverage;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
