package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code course.completed}. */
public record CourseCompletedEvent(
        UUID eventId,
        Instant occurredAt,
        UUID userId,
        String email,
        UUID courseId,
        String courseTitle,
        String certificateKey
) implements DomainEvent {

    public static CourseCompletedEvent of(UUID userId, String email, UUID courseId, String courseTitle, String certificateKey) {
        return new CourseCompletedEvent(UUID.randomUUID(), Instant.now(), userId, email, courseId, courseTitle, certificateKey);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.COURSE_COMPLETED;
    }
}
