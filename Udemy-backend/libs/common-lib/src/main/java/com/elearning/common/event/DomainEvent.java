package com.elearning.common.event;

import java.time.Instant;
import java.util.UUID;

/**
 * Base type of every event published on the {@code elearning.events} exchange.
 * Event classes are records, so this is an interface rather than an abstract class.
 * The JSON payload contains {@code eventId}, {@code occurredAt} and the event's own fields.
 */
public interface DomainEvent {

    UUID eventId();

    Instant occurredAt();

    /** Routing key on the {@code elearning.events} topic exchange; see {@link EventRoutingKeys}. Not part of the payload. */
    String routingKey();
}
