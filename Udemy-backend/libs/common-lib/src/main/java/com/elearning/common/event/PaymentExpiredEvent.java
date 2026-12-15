package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/** Routing key {@code payment.expired}. */
public record PaymentExpiredEvent(
        UUID eventId,
        Instant occurredAt,
        UUID paymentId,
        UUID orderId
) implements DomainEvent {

    public static PaymentExpiredEvent of(UUID paymentId, UUID orderId) {
        return new PaymentExpiredEvent(UUID.randomUUID(), Instant.now(), paymentId, orderId);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.PAYMENT_EXPIRED;
    }
}
