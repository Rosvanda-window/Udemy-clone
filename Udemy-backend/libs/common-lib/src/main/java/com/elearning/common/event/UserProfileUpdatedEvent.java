package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code user.profile-updated}. Sent when a user changes their display name. */
public record UserProfileUpdatedEvent(
        UUID eventId,
        Instant occurredAt,
        UUID userId,
        String name
) implements DomainEvent {

    public static UserProfileUpdatedEvent of(UUID userId, String name) {
        return new UserProfileUpdatedEvent(UUID.randomUUID(), Instant.now(), userId, name);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.USER_PROFILE_UPDATED;
    }
}
