package com.elearning.course.course;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Component;

/** Number of READY lectures and total video seconds, for many courses with one query. */
@Component
public class CourseStats {

    public record Stats(int lectureCount, int durationSeconds) {
        public static final Stats EMPTY = new Stats(0, 0);
    }

    private final LectureRepository lectureRepository;

    CourseStats(LectureRepository lectureRepository) {
        this.lectureRepository = lectureRepository;
    }

    public Map<UUID, Stats> load(Collection<UUID> courseIds) {
        Map<UUID, Stats> result = new HashMap<>();
        if (courseIds.isEmpty()) {
            return result;
        }
        for (Object[] row : lectureRepository.statsByCourse(courseIds, LectureStatus.READY)) {
            result.put((UUID) row[0], new Stats(((Number) row[1]).intValue(), ((Number) row[2]).intValue()));
        }
        return result;
    }

    public Stats of(UUID courseId) {
        return load(java.util.List.of(courseId)).getOrDefault(courseId, Stats.EMPTY);
    }
}
