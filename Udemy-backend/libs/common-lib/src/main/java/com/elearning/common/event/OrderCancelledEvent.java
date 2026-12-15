package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code order.cancelled}. */
public record OrderCancelledEvent(
        UUID eventId,
        Instant occurredAt,
        UUID orderId,
        UUID userId
) implements DomainEvent {

    public static OrderCancelledEvent of(UUID orderId, UUID userId) {
        return new OrderCancelledEvent(UUID.randomUUID(), Instant.now(), orderId, userId);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.ORDER_CANCELLED;
    }
}
