package com.elearning.learning.review;

import java.time.Instant;
import java.util.UUID;

public record ReviewResponse(UUID id, String authorName, int rating, String text, Instant createdAt) {

    static ReviewResponse from(Review review) {
        return new ReviewResponse(review.getId(), review.getAuthorName(), review.getRating(), review.getText(), review.getCreatedAt());
    }
}
