package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code course.approved}. */
public record CourseApprovedEvent(
        UUID eventId,
        Instant occurredAt,
        UUID courseId,
        UUID instructorId,
        String title
) implements DomainEvent {

    public static CourseApprovedEvent of(UUID courseId, UUID instructorId, String title) {
        return new CourseApprovedEvent(UUID.randomUUID(), Instant.now(), courseId, instructorId, title);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.COURSE_APPROVED;
    }
}
