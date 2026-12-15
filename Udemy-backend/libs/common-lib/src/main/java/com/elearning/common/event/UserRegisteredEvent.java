package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code user.registered}. */
public record UserRegisteredEvent(
        UUID eventId,
        Instant occurredAt,
        UUID userId,
        String email,
        String name
) implements DomainEvent {

    public static UserRegisteredEvent of(UUID userId, String email, String name) {
        return new UserRegisteredEvent(UUID.randomUUID(), Instant.now(), userId, email, name);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.USER_REGISTERED;
    }
}
