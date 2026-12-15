package com.elearning.common.idempotency;

import java.time.Instant;
import java.util.UUID;

import com.elearning.common.event.DomainEvent;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Makes a consumer idempotent. Call it first, inside the consumer's transaction:
 * <pre>
 * &#64;RabbitListener(queues = "...")
 * &#64;Transactional
 * public void on(OrderPaidEvent event) {
 *     if (!guard.firstTime(event)) {
 *         return; // duplicate delivery
 *     }
 *     ...
 * }
 * </pre>
 * Two concurrent deliveries of the same event: one insert fails on the primary key, its transaction
 * rolls back, the message is redelivered and then skipped.
 */
public class ProcessedEventGuard {

    private final ProcessedEventRepository repository;

    public ProcessedEventGuard(ProcessedEventRepository repository) {
        this.repository = repository;
    }

    /** Records the event and returns {@code true} the first time; returns {@code false} for a known {@code eventId}. */
    @Transactional(propagation = Propagation.MANDATORY)
    public boolean firstTime(UUID eventId, String routingKey) {
        if (repository.existsById(eventId)) {
            return false;
        }
        repository.saveAndFlush(new ProcessedEvent(eventId, routingKey, Instant.now()));
        return true;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public boolean firstTime(DomainEvent event) {
        return firstTime(event.eventId(), event.routingKey());
    }
}
