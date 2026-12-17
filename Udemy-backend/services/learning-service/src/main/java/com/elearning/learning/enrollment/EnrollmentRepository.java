package com.elearning.learning.enrollment;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EnrollmentRepository extends JpaRepository<Enrollment, UUID> {

    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);

    Optional<Enrollment> findByUserIdAndCourseId(UUID userId, UUID courseId);

    Page<Enrollment> findByUserId(UUID userId, Pageable pageable);

    /** One row of {@link #countPerDaySince}: a UTC day as {@code yyyy-MM-dd} and how many enrollments that day. */
    interface DayCount {
        String getDay();

        long getTotal();
    }

    /** Enrollments per UTC day since a moment, oldest day first. Only days with at least one enrollment appear. */
    @Query(value = """
            select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD') as day, count(*) as total
            from enrollments
            where created_at >= :since
            group by 1
            order by 1
            """, nativeQuery = true)
    List<DayCount> countPerDaySince(@Param("since") Instant since);

    /** Locks the row, so two "mark complete" calls for one enrollment run one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Enrollment e where e.userId = :userId and e.courseId = :courseId")
    Optional<Enrollment> findForUpdate(@Param("userId") UUID userId, @Param("courseId") UUID courseId);
}
