package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code review.updated}. */
public record ReviewUpdatedEvent(
        UUID eventId,
        Instant occurredAt,
        UUID courseId,
        int rating,
        int previousRating
) implements DomainEvent {

    public static ReviewUpdatedEvent of(UUID courseId, int rating, int previousRating) {
        return new ReviewUpdatedEvent(UUID.randomUUID(), Instant.now(), courseId, rating, previousRating);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.REVIEW_UPDATED;
    }
}
