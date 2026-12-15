package com.elearning.learning.enrollment;

import java.time.Instant;
import java.util.UUID;

/** One card of "My learning". */
public record MyCourseResponse(
        UUID courseId,
        String slug,
        String title,
        String instructorName,
        int percent,
        boolean completed,
        UUID lastLectureId,
        Instant enrolledAt,
        Instant completedAt
) {
}
