package com.elearning.learning.review;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    Page<Review> findByCourseId(UUID courseId, Pageable pageable);

    Optional<Review> findByUserIdAndCourseId(UUID userId, UUID courseId);
}
