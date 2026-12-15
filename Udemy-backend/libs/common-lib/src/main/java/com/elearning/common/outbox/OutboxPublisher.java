package com.elearning.common.outbox;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;

import com.elearning.common.event.EventRoutingKeys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Scheduled job: publishes unsent {@code outbox_events} rows to the {@code elearning.events} exchange
 * and marks them sent. Delivery is at-least-once, so consumers must be idempotent
 * (see {@code com.elearning.common.idempotency.ProcessedEventGuard}).
 */
public class OutboxPublisher {

    public static final String EVENT_TYPE_HEADER = "eventType";

    private static final Logger log = LoggerFactory.getLogger(OutboxPublisher.class);

    private final OutboxEventRepository repository;
    private final RabbitTemplate rabbitTemplate;
    private final TransactionTemplate transactionTemplate;

    public OutboxPublisher(OutboxEventRepository repository,
                           RabbitTemplate rabbitTemplate,
                           PlatformTransactionManager transactionManager) {
        this.repository = repository;
        this.rabbitTemplate = rabbitTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Scheduled(fixedDelayString = "${elearning.outbox.publish-delay:2000}")
    public void publishPending() {
        Integer published = transactionTemplate.execute(status -> publishBatch());
        if (published != null && published > 0) {
            log.debug("Published {} outbox event(s)", published);
        }
    }

    private int publishBatch() {
        List<OutboxEvent> pending = repository.findTop100BySentAtIsNullOrderByCreatedAtAsc();
        int count = 0;
        for (OutboxEvent event : pending) {
            try {
                rabbitTemplate.send(EventRoutingKeys.EXCHANGE, event.getRoutingKey(), toMessage(event));
            } catch (RuntimeException ex) {
                // Keep the row unsent; the next run retries it (and everything after it, to keep order).
                log.warn("Could not publish outbox event {} ({}): {}", event.getId(), event.getRoutingKey(), ex.getMessage());
                break;
            }
            event.markSent(Instant.now());
            count++;
        }
        return count;
    }

    private static Message toMessage(OutboxEvent event) {
        return MessageBuilder.withBody(event.getPayload().getBytes(StandardCharsets.UTF_8))
                .setContentType(MessageProperties.CONTENT_TYPE_JSON)
                .setContentEncoding(StandardCharsets.UTF_8.name())
                .setMessageId(event.getId().toString())
                .setHeader(EVENT_TYPE_HEADER, event.getRoutingKey())
                .setDeliveryMode(MessageDeliveryMode.PERSISTENT)
                .build();
    }
}
