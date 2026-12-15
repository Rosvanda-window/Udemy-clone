package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code review.created}. */
public record ReviewCreatedEvent(
        UUID eventId,
        Instant occurredAt,
        UUID courseId,
        int rating
) implements DomainEvent {

    public static ReviewCreatedEvent of(UUID courseId, int rating) {
        return new ReviewCreatedEvent(UUID.randomUUID(), Instant.now(), courseId, rating);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.REVIEW_CREATED;
    }
}
