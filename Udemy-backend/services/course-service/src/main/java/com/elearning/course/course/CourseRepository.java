package com.elearning.course.course;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CourseRepository extends JpaRepository<Course, UUID>, JpaSpecificationExecutor<Course> {

    Optional<Course> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsByCategoryId(UUID categoryId);

    Page<Course> findByInstructorId(UUID instructorId, Pageable pageable);

    Page<Course> findByStatus(CourseStatus status, Pageable pageable);

    List<Course> findByIdIn(Collection<UUID> ids);

    long countByInstructorIdAndStatus(UUID instructorId, CourseStatus status);

    @Query("select coalesce(sum(c.studentCount), 0) from Course c where c.instructorId = :instructorId and c.status = :status")
    long sumStudentCount(@Param("instructorId") UUID instructorId, @Param("status") CourseStatus status);

    /** Counts a new student without reading the row first, so two events at once cannot lose a count. */
    @Modifying
    @Query("update Course c set c.studentCount = c.studentCount + 1 where c.id = :id")
    int incrementStudentCount(@Param("id") UUID id);

    /** Copies a new display name onto every course of the instructor. */
    @Modifying
    @Query("update Course c set c.instructorName = :name where c.instructorId = :instructorId and c.instructorName <> :name")
    int renameInstructor(@Param("instructorId") UUID instructorId, @Param("name") String name);

    /** Locks the row, so two review events for one course are applied one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Course c where c.id = :id")
    Optional<Course> findByIdForUpdate(@Param("id") UUID id);

    @Query("select c.price from Course c where c.id = :id")
    Optional<BigDecimal> findPriceById(@Param("id") UUID id);
}
