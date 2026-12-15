package com.elearning.notification.events;

import com.elearning.common.event.CourseApprovedEvent;
import com.elearning.common.event.CourseCompletedEvent;
import com.elearning.common.event.DomainEvent;
import com.elearning.common.event.EventRoutingKeys;
import com.elearning.common.event.InstructorApprovedEvent;
import com.elearning.common.event.OrderCancelledEvent;
import com.elearning.common.event.OrderPaidEvent;
import com.elearning.common.event.UserRegisteredEvent;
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

/**
 * Safe to receive the same event twice: the event id is saved in the same transaction, and a second delivery
 * is skipped. If Knock fails for good, the transaction rolls back (the id is not saved) and the message is dropped.
 */
@Component
public class NotificationEventListener {

    private static final Logger log = LoggerFactory.getLogger(NotificationEventListener.class);

    private final NotificationService service;
    private final ProcessedEventGuard guard;
    private final JsonMapper jsonMapper;

    NotificationEventListener(NotificationService service, ProcessedEventGuard guard, JsonMapper jsonMapper) {
        this.service = service;
        this.guard = guard;
        this.jsonMapper = jsonMapper;
    }

    @RabbitListener(queues = RabbitTopology.QUEUE)
    @Transactional
    public void on(Message message) {
        Object type = message.getMessageProperties().getHeader(OutboxPublisher.EVENT_TYPE_HEADER);
        if (EventRoutingKeys.USER_REGISTERED.equals(type)) {
            UserRegisteredEvent event = read(message, UserRegisteredEvent.class);
            if (guard.firstTime(event)) {
                service.userRegistered(event);
            }
        } else if (EventRoutingKeys.INSTRUCTOR_APPROVED.equals(type)) {
            InstructorApprovedEvent event = read(message, InstructorApprovedEvent.class);
            if (guard.firstTime(event)) {
                service.instructorApproved(event);
            }
        } else if (EventRoutingKeys.COURSE_APPROVED.equals(type)) {
            CourseApprovedEvent event = read(message, CourseApprovedEvent.class);
            if (guard.firstTime(event)) {
                service.courseApproved(event);
            }
        } else if (EventRoutingKeys.ORDER_PAID.equals(type)) {
            OrderPaidEvent event = read(message, OrderPaidEvent.class);
            if (guard.firstTime(event)) {
                service.orderPaid(event);
            }
        } else if (EventRoutingKeys.ORDER_CANCELLED.equals(type)) {
            OrderCancelledEvent event = read(message, OrderCancelledEvent.class);
            if (guard.firstTime(event)) {
                service.orderCancelled(event);
            }
        } else if (EventRoutingKeys.COURSE_COMPLETED.equals(type)) {
            CourseCompletedEvent event = read(message, CourseCompletedEvent.class);
            if (guard.firstTime(event)) {
                service.courseCompleted(event);
            }
        } else {
            log.warn("Ignoring a message of unknown type {}", type);
        }
    }

    private <T extends DomainEvent> T read(Message message, Class<T> type) {
        return EventMessages.read(jsonMapper, message, type);
    }
}
