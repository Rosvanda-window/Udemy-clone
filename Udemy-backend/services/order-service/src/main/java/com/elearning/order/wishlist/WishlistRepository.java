package com.elearning.order.wishlist;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface WishlistRepository extends JpaRepository<WishlistItem, UUID> {

    List<WishlistItem> findByUserIdOrderByCreatedAtDesc(UUID userId);

    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);

    @Transactional
    @Modifying
    @Query("delete from WishlistItem w where w.userId = :userId and w.courseId = :courseId")
    void remove(@Param("userId") UUID userId, @Param("courseId") UUID courseId);

    @Transactional
    @Modifying
    @Query("delete from WishlistItem w where w.userId = :userId and w.courseId in :courseIds")
    void removeAll(@Param("userId") UUID userId, @Param("courseIds") Collection<UUID> courseIds);
}
