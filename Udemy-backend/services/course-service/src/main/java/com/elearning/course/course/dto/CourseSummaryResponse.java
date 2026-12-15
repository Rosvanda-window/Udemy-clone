package com.elearning.course.course.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.elearning.course.course.CourseLevel;
import com.elearning.course.course.CourseStatus;

/** A course in a list (catalog, my courses, review queue). */
public record CourseSummaryResponse(
        UUID id,
        String slug,
        String title,
        String subtitle,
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
        CourseStatus status,
        Instant createdAt,
        Instant updatedAt
) {
}
