package com.elearning.course.course;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LectureRepository extends JpaRepository<Lecture, UUID> {

    List<Lecture> findByCourseId(UUID courseId);

    List<Lecture> findBySectionIdOrderByPositionAsc(UUID sectionId);

    Optional<Lecture> findByMuxUploadId(String muxUploadId);

    Optional<Lecture> findByMuxAssetId(String muxAssetId);

    boolean existsByCourseIdAndStatus(UUID courseId, LectureStatus status);

    void deleteBySectionId(UUID sectionId);

    @Query("select coalesce(max(l.position), -1) from Lecture l where l.sectionId = :sectionId")
    int maxPosition(@Param("sectionId") UUID sectionId);

    /** One row per course: [courseId, number of READY lectures, total seconds]. */
    @Query("select l.courseId, count(l), coalesce(sum(l.durationSeconds), 0) from Lecture l "
            + "where l.courseId in :courseIds and l.status = :status group by l.courseId")
    List<Object[]> statsByCourse(@Param("courseIds") Collection<UUID> courseIds, @Param("status") LectureStatus status);
}
