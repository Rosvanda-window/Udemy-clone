package com.elearning.order.wishlist;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record WishlistItemResponse(UUID courseId, String slug, String title, String instructorName,
                                   BigDecimal price, Instant addedAt) {
}
