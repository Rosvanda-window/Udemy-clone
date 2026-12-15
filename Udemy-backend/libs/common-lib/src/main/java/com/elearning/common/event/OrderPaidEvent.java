package com.elearning.common.event;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Routing key {@code order.paid}. */
public record OrderPaidEvent(
        UUID eventId,
        Instant occurredAt,
        UUID orderId,
        String orderNumber,
        UUID userId,
        String email,
        String name,
        BigDecimal total,
        List<Item> items
) implements DomainEvent {

    public static OrderPaidEvent of(UUID orderId, String orderNumber, UUID userId, String email, String name,
                                    BigDecimal total, List<Item> items) {
        return new OrderPaidEvent(UUID.randomUUID(), Instant.now(), orderId, orderNumber, userId, email, name, total, List.copyOf(items));
    }

    /** One purchased course in the order. */
    public record Item(UUID courseId, String courseTitle, UUID instructorId, BigDecimal price) {
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.ORDER_PAID;
    }
}
