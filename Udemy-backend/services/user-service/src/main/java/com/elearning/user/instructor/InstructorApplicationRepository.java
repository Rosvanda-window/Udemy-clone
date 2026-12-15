package com.elearning.user.instructor;

import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface InstructorApplicationRepository extends JpaRepository<InstructorApplication, UUID> {

    boolean existsByUserIdAndStatus(UUID userId, ApplicationStatus status);

    Optional<InstructorApplication> findFirstByUserIdOrderByCreatedAtDesc(UUID userId);

    Page<InstructorApplication> findByStatus(ApplicationStatus status, Pageable pageable);

    /** Locks the row, so two admins cannot review the same application at the same time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from InstructorApplication a where a.id = :id")
    Optional<InstructorApplication> findByIdForUpdate(@Param("id") UUID id);
}
