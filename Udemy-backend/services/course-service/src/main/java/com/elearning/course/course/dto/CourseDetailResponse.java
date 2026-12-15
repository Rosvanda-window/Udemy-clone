package com.elearning.course.course.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.elearning.course.course.CourseLevel;
import com.elearning.course.course.CourseStatus;

/**
 * A whole course. The public page fills {@code instructor} and shows only READY lectures.
 * The owner view fills {@code rejectionReason} and {@code thumbnailKey} and shows every lecture.
 */
public record CourseDetailResponse(
        UUID id,
        String slug,
        String title,
        String subtitle,
        String description,
        UUID instructorId,
        String instructorName,
        String categorySlug,
        String categoryName,
        BigDecimal price,
        BigDecimal rating,
        int reviewCount,
        int studentCount,
        int durationSeconds,
        int lectureCount,
        CourseLevel level,
        String language,
        String thumbnailUrl,
        String thumbnailKey,
        CourseStatus status,
        String rejectionReason,
        List<String> whatYouWillLearn,
        List<String> requirements,
        List<SectionResponse> sections,
        InstructorInfo instructor,
        /** Share of reviews per star in percent. Index 0 = 5 stars, index 4 = 1 star. */
        int[] ratingBreakdown,
        Instant createdAt,
        Instant updatedAt
) {
}
