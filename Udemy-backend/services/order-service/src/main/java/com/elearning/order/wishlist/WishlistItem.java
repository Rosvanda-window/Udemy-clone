package com.elearning.order.wishlist;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "wishlist_items")
public class WishlistItem {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "course_id", nullable = false, updatable = false)
    private UUID courseId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected WishlistItem() {
    }

    public static WishlistItem of(UUID userId, UUID courseId) {
        WishlistItem item = new WishlistItem();
        item.id = UUID.randomUUID();
        item.userId = userId;
        item.courseId = courseId;
        item.createdAt = Instant.now();
        return item;
    }

    public UUID getCourseId() {
        return courseId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
