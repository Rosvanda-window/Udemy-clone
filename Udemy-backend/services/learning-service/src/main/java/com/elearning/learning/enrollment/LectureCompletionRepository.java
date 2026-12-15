package com.elearning.learning.enrollment;

import java.util.Set;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LectureCompletionRepository extends JpaRepository<LectureCompletion, UUID> {

    @Query("select c.lectureId from LectureCompletion c where c.enrollmentId = :enrollmentId")
    Set<UUID> lectureIds(@Param("enrollmentId") UUID enrollmentId);

    boolean existsByEnrollmentIdAndLectureId(UUID enrollmentId, UUID lectureId);

    @Modifying
    @Query("delete from LectureCompletion c where c.enrollmentId = :enrollmentId and c.lectureId = :lectureId")
    void remove(@Param("enrollmentId") UUID enrollmentId, @Param("lectureId") UUID lectureId);
}
