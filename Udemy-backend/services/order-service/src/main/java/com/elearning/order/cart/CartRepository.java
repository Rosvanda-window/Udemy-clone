package com.elearning.order.cart;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface CartRepository extends JpaRepository<CartItem, UUID> {

    List<CartItem> findByUserIdOrderByCreatedAtAsc(UUID userId);

    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);

    @Transactional
    @Modifying
    @Query("delete from CartItem c where c.userId = :userId and c.courseId = :courseId")
    void remove(@Param("userId") UUID userId, @Param("courseId") UUID courseId);

    @Transactional
    @Modifying
    @Query("delete from CartItem c where c.userId = :userId and c.courseId in :courseIds")
    void removeAll(@Param("userId") UUID userId, @Param("courseIds") Collection<UUID> courseIds);
}
