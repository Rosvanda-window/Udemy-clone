package com.elearning.common.messaging;

import com.elearning.common.event.DomainEvent;
import org.springframework.amqp.core.Message;
import tools.jackson.databind.json.JsonMapper;

/**
 * Reads a RabbitMQ message that the outbox job published (the body is the event as JSON).
 * Listeners take a {@link Message} and call {@code EventMessages.read(jsonMapper, message, SomeEvent.class)}.
 */
public final class EventMessages {

    private EventMessages() {
    }

    public static <T extends DomainEvent> T read(JsonMapper jsonMapper, Message message, Class<T> type) {
        return jsonMapper.readValue(message.getBody(), type);
    }
}
