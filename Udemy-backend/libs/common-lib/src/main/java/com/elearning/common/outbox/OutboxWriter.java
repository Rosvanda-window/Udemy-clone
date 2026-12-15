package com.elearning.common.outbox;

import com.elearning.common.event.DomainEvent;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/**
 * The only way business code publishes an event: call {@link #write(DomainEvent)} inside the
 * transaction that makes the change. Never call the RabbitMQ template from business code.
 */
public class OutboxWriter {

    private final OutboxEventRepository repository;
    private final JsonMapper jsonMapper;

    public OutboxWriter(OutboxEventRepository repository, JsonMapper jsonMapper) {
        this.repository = repository;
        this.jsonMapper = jsonMapper;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void write(DomainEvent event) {
        String payload = jsonMapper.writeValueAsString(event);
        repository.save(new OutboxEvent(event.eventId(), event.routingKey(), payload, event.occurredAt()));
    }
}
