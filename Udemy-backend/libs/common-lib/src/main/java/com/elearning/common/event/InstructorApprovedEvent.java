package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code instructor.approved}. */
public record InstructorApprovedEvent(
        UUID eventId,
        Instant occurredAt,
        UUID userId,
        String email,
        String name
) implements DomainEvent {

    public static InstructorApprovedEvent of(UUID userId, String email, String name) {
        return new InstructorApprovedEvent(UUID.randomUUID(), Instant.now(), userId, email, name);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.INSTRUCTOR_APPROVED;
    }
}
