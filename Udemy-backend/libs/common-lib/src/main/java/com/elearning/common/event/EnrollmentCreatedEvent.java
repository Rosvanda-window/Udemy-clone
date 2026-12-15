package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code enrollment.created}. */
public record EnrollmentCreatedEvent(
        UUID eventId,
        Instant occurredAt,
        UUID courseId,
        UUID userId
) implements DomainEvent {

    public static EnrollmentCreatedEvent of(UUID courseId, UUID userId) {
        return new EnrollmentCreatedEvent(UUID.randomUUID(), Instant.now(), courseId, userId);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.ENROLLMENT_CREATED;
    }
}
