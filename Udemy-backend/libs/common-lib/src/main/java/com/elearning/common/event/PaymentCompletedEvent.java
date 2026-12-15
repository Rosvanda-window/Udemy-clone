package com.elearning.common.event;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Routing key {@code payment.completed}. */
public record PaymentCompletedEvent(
        UUID eventId,
        Instant occurredAt,
        UUID paymentId,
        UUID orderId,
        BigDecimal amount,
        Instant paidAt,
        String bakongHash
) implements DomainEvent {

    public static PaymentCompletedEvent of(UUID paymentId, UUID orderId, BigDecimal amount, Instant paidAt, String bakongHash) {
        return new PaymentCompletedEvent(UUID.randomUUID(), Instant.now(), paymentId, orderId, amount, paidAt, bakongHash);
    }

    @Override
    public String routingKey() {
        return EventRoutingKeys.PAYMENT_COMPLETED;
    }
}
