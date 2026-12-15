package com.elearning.learning.events;

import com.elearning.common.event.EventRoutingKeys;
import com.elearning.common.event.OrderPaidEvent;
import com.elearning.common.idempotency.ProcessedEventGuard;
import com.elearning.common.messaging.EventMessages;
import com.elearning.common.outbox.OutboxPublisher;
import com.elearning.learning.enrollment.EnrollmentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** A paid order gives the learner access to every course in it. Safe to receive the same event twice. */
@Component
public class OrderPaidListener {

    private static final Logger log = LoggerFactory.getLogger(OrderPaidListener.class);

    private final EnrollmentService enrollmentService;
    private final ProcessedEventGuard guard;
    private final JsonMapper jsonMapper;

    OrderPaidListener(EnrollmentService enrollmentService, ProcessedEventGuard guard, JsonMapper jsonMapper) {
        this.enrollmentService = enrollmentService;
        this.guard = guard;
        this.jsonMapper = jsonMapper;
    }

    @RabbitListener(queues = RabbitTopology.QUEUE)
    @Transactional
    public void on(Message message) {
        Object type = message.getMessageProperties().getHeader(OutboxPublisher.EVENT_TYPE_HEADER);
        if (!EventRoutingKeys.ORDER_PAID.equals(type)) {
            log.warn("Ignoring a message of unknown type {}", type);
            return;
        }
        OrderPaidEvent event = EventMessages.read(jsonMapper, message, OrderPaidEvent.class);
        if (guard.firstTime(event)) {
            enrollmentService.enrollFromOrder(event);
        }
    }
}
