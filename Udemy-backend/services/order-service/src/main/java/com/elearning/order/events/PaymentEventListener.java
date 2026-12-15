package com.elearning.order.events;

import com.elearning.common.event.EventRoutingKeys;
import com.elearning.common.event.PaymentCompletedEvent;
import com.elearning.common.event.PaymentExpiredEvent;
import com.elearning.common.idempotency.ProcessedEventGuard;
import com.elearning.common.messaging.EventMessages;
import com.elearning.common.outbox.OutboxPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** Safe to receive the same event twice. */
@Component
public class PaymentEventListener {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventListener.class);

    private final PaymentEventService service;
    private final ProcessedEventGuard guard;
    private final JsonMapper jsonMapper;

    PaymentEventListener(PaymentEventService service, ProcessedEventGuard guard, JsonMapper jsonMapper) {
        this.service = service;
        this.guard = guard;
        this.jsonMapper = jsonMapper;
    }

    @RabbitListener(queues = RabbitTopology.QUEUE)
    @Transactional
    public void on(Message message) {
        Object type = message.getMessageProperties().getHeader(OutboxPublisher.EVENT_TYPE_HEADER);
        if (EventRoutingKeys.PAYMENT_COMPLETED.equals(type)) {
            PaymentCompletedEvent event = EventMessages.read(jsonMapper, message, PaymentCompletedEvent.class);
            if (guard.firstTime(event)) {
                service.paymentCompleted(event);
            }
        } else if (EventRoutingKeys.PAYMENT_EXPIRED.equals(type)) {
            PaymentExpiredEvent event = EventMessages.read(jsonMapper, message, PaymentExpiredEvent.class);
            if (guard.firstTime(event)) {
                service.paymentExpired(event);
            }
        } else {
            log.warn("Ignoring a message of unknown type {}", type);
        }
    }
}
