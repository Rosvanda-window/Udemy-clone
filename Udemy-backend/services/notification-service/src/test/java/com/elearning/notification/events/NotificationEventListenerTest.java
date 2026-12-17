package com.elearning.notification.events;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.elearning.common.event.CourseApprovedEvent;
import com.elearning.common.event.CourseCompletedEvent;
import com.elearning.common.event.DomainEvent;
import com.elearning.common.event.EventRoutingKeys;
import com.elearning.common.event.InstructorApprovedEvent;
import com.elearning.common.event.OrderCancelledEvent;
import com.elearning.common.event.OrderPaidEvent;
import com.elearning.common.event.UserRegisteredEvent;
import com.elearning.notification.AbstractIntegrationTest;
import com.elearning.notification.knock.KnockClient;
import com.elearning.notification.knock.KnockException;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.json.JsonMapper;

class NotificationEventListenerTest extends AbstractIntegrationTest {

    @Autowired
    NotificationEventListener listener;

    @Autowired
    JsonMapper jsonMapper;

    private Message message(String routingKey, DomainEvent event) {
        return MessageBuilder.withBody(jsonMapper.writeValueAsBytes(event))
                .setContentType("application/json")
                .setHeader("eventType", routingKey)
                .build();
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> triggered(String workflow, UUID recipientId) {
        ArgumentCaptor<Map<String, Object>> data = ArgumentCaptor.forClass(Map.class);
        ArgumentCaptor<KnockClient.Recipient> recipient = ArgumentCaptor.forClass(KnockClient.Recipient.class);
        verify(knock).trigger(eq(workflow), recipient.capture(), data.capture());
        assertThat(recipient.getValue().id()).isEqualTo(recipientId.toString());
        return data.getValue();
    }

    @Test
    void welcomeEmailForANewUser() {
        UUID userId = UUID.randomUUID();
        listener.on(message(EventRoutingKeys.USER_REGISTERED, UserRegisteredEvent.of(userId, "dara@rean.test", "Sok Dara")));
        ArgumentCaptor<KnockClient.Recipient> recipient = ArgumentCaptor.forClass(KnockClient.Recipient.class);
        verify(knock).trigger(eq("user-registered"), recipient.capture(), any());
        assertThat(recipient.getValue()).isEqualTo(new KnockClient.Recipient(userId.toString(), "dara@rean.test", "Sok Dara"));
    }

    @Test
    void sameEventTwiceSendsOneEmail() {
        Message message = message(EventRoutingKeys.INSTRUCTOR_APPROVED, InstructorApprovedEvent.of(UUID.randomUUID(), "t@rean.test", "Teacher"));
        listener.on(message);
        listener.on(message);
        verify(knock, times(1)).trigger(eq("instructor-approved"), any(), any());
    }

    @Test
    void courseApprovedGoesToTheInstructor() {
        UUID instructorId = UUID.randomUUID();
        listener.on(message(EventRoutingKeys.COURSE_APPROVED, CourseApprovedEvent.of(UUID.randomUUID(), instructorId, "Java Basics")));
        assertThat(triggered("course-approved", instructorId)).containsEntry("courseTitle", "Java Basics");
    }

    @Test
    void receiptListsTheCourses() {
        UUID userId = UUID.randomUUID();
        OrderPaidEvent event = OrderPaidEvent.of(UUID.randomUUID(), "ORD-20261201-000001", userId, "dara@rean.test", "Sok Dara",
                new BigDecimal("29.99"), List.of(
                        new OrderPaidEvent.Item(UUID.randomUUID(), "Java Basics", UUID.randomUUID(), new BigDecimal("19.99")),
                        new OrderPaidEvent.Item(UUID.randomUUID(), "Spring Boot", UUID.randomUUID(), new BigDecimal("10.00"))));
        listener.on(message(EventRoutingKeys.ORDER_PAID, event));
        Map<String, Object> data = triggered("order-paid", userId);
        assertThat(data).containsEntry("orderNumber", "ORD-20261201-000001").containsEntry("total", "29.99");
        assertThat((List<?>) data.get("items")).hasSize(2);
    }

    @Test
    void eachInstructorIsToldAboutTheirOwnCoursesInTheOrder() {
        UUID buyerId = UUID.randomUUID();
        UUID anna = UUID.randomUUID();
        UUID bob = UUID.randomUUID();
        OrderPaidEvent event = OrderPaidEvent.of(UUID.randomUUID(), "ORD-20261201-000002", buyerId, "dara@rean.test", "Sok Dara",
                new BigDecimal("40.00"), List.of(
                        new OrderPaidEvent.Item(UUID.randomUUID(), "Java Basics", anna, new BigDecimal("10.00")),
                        new OrderPaidEvent.Item(UUID.randomUUID(), "Spring Boot", anna, new BigDecimal("20.00")),
                        new OrderPaidEvent.Item(UUID.randomUUID(), "UI Design", bob, new BigDecimal("10.00"))));
        listener.on(message(EventRoutingKeys.ORDER_PAID, event));

        ArgumentCaptor<KnockClient.Recipient> recipient = ArgumentCaptor.forClass(KnockClient.Recipient.class);
        @SuppressWarnings("unchecked")
        ArgumentCaptor<Map<String, Object>> data = ArgumentCaptor.forClass(Map.class);
        verify(knock, times(2)).trigger(eq("course-sold"), recipient.capture(), data.capture());
        assertThat(recipient.getAllValues()).extracting(KnockClient.Recipient::id)
                .containsExactlyInAnyOrder(anna.toString(), bob.toString());
        int annaAt = recipient.getAllValues().get(0).id().equals(anna.toString()) ? 0 : 1;
        assertThat((List<?>) data.getAllValues().get(annaAt).get("courses")).hasSize(2);
        assertThat(data.getAllValues().get(annaAt)).containsEntry("studentName", "Sok Dara");
        verify(knock, times(1)).trigger(eq("order-paid"), any(), any());
    }

    @Test
    void ifTellingTheInstructorFailsTheReceiptIsStillSent() {
        UUID buyerId = UUID.randomUUID();
        OrderPaidEvent event = OrderPaidEvent.of(UUID.randomUUID(), "ORD-20261201-000003", buyerId, "dara@rean.test", "Sok Dara",
                new BigDecimal("10.00"), List.of(
                        new OrderPaidEvent.Item(UUID.randomUUID(), "Java Basics", UUID.randomUUID(), new BigDecimal("10.00"))));
        doThrow(new KnockException("unknown workflow", null)).when(knock).trigger(eq("course-sold"), any(), any());

        listener.on(message(EventRoutingKeys.ORDER_PAID, event));

        verify(knock).trigger(eq("order-paid"), any(), any());
        Integer saved = jdbc.queryForObject("select count(*) from processed_events where event_id = ?", Integer.class, event.eventId());
        assertThat(saved).isEqualTo(1);
    }

    @Test
    void cancelledAndCompletedEmails() {
        UUID userId = UUID.randomUUID();
        listener.on(message(EventRoutingKeys.ORDER_CANCELLED, OrderCancelledEvent.of(UUID.randomUUID(), userId)));
        assertThat(triggered("order-cancelled", userId)).containsKey("cartUrl");

        UUID learnerId = UUID.randomUUID();
        listener.on(message(EventRoutingKeys.COURSE_COMPLETED,
                CourseCompletedEvent.of(learnerId, "dara@rean.test", UUID.randomUUID(), "Java Basics", "certificates/x.pdf")));
        assertThat(triggered("course-completed", learnerId)).containsEntry("courseTitle", "Java Basics");
    }

    @Test
    void ifKnockFailsTheEventIsNotMarkedAsHandled() {
        UUID userId = UUID.randomUUID();
        UserRegisteredEvent event = UserRegisteredEvent.of(userId, "dara@rean.test", "Sok Dara");
        doThrow(new KnockException("down", null)).when(knock).trigger(any(), any(), any());

        assertThatThrownBy(() -> listener.on(message(EventRoutingKeys.USER_REGISTERED, event))).isInstanceOf(KnockException.class);
        Integer saved = jdbc.queryForObject("select count(*) from processed_events where event_id = ?", Integer.class, event.eventId());
        assertThat(saved).isZero();
    }

    @Test
    void unknownMessagesAreIgnored() {
        listener.on(MessageBuilder.withBody("{}".getBytes()).setHeader("eventType", "something.else").build());
        verify(knock, never()).trigger(any(), any(), any());
    }
}
