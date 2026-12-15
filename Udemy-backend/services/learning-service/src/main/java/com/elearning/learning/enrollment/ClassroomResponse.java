package com.elearning.learning.enrollment;

import java.util.Set;
import java.util.UUID;

/** What the course player needs about this learner: done lectures, where to continue, progress. */
public record ClassroomResponse(
        UUID courseId,
        Set<UUID> completedLectureIds,
        UUID lastLectureId,
        int percent,
        boolean finished,
        boolean certificateAvailable
) {
}
