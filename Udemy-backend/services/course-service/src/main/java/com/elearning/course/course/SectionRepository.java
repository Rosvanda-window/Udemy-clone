package com.elearning.course.course;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SectionRepository extends JpaRepository<Section, UUID> {

    List<Section> findByCourseIdOrderByPositionAsc(UUID courseId);

    @Query("select coalesce(max(s.position), -1) from Section s where s.courseId = :courseId")
    int maxPosition(@Param("courseId") UUID courseId);
}
