package com.elearning.notification.events;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.elearning.common.event.CourseApprovedEvent;
import com.elearning.common.event.CourseCompletedEvent;
import com.elearning.common.event.InstructorApprovedEvent;
import com.elearning.common.event.OrderCancelledEvent;
import com.elearning.common.event.OrderPaidEvent;
import com.elearning.common.event.UserRegisteredEvent;
import com.elearning.notification.knock.KnockClient;
import com.elearning.notification.knock.KnockClient.Recipient;
import com.elearning.notification.knock.KnockException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** One method per event: choose the Knock workflow, the person and the data for the email template. */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final KnockClient knock;
    private final Map<String, String> workflows;
    private final String appUrl;

    NotificationService(KnockClient knock,
                        @Value("${knock.workflows.user-registered}") String userRegistered,
                        @Value("${knock.workflows.instructor-approved}") String instructorApproved,
                        @Value("${knock.workflows.course-approved}") String courseApproved,
                        @Value("${knock.workflows.order-paid}") String orderPaid,
                        @Value("${knock.workflows.order-cancelled}") String orderCancelled,
                        @Value("${knock.workflows.course-completed}") String courseCompleted,
                        @Value("${knock.workflows.course-sold}") String courseSold,
                        @Value("${notification.app-url}") String appUrl) {
        this.knock = knock;
        this.workflows = Map.of(
                "user-registered", userRegistered,
                "instructor-approved", instructorApproved,
                "course-approved", courseApproved,
                "order-paid", orderPaid,
                "order-cancelled", orderCancelled,
                "course-completed", courseCompleted,
                "course-sold", courseSold);
        this.appUrl = appUrl.endsWith("/") ? appUrl.substring(0, appUrl.length() - 1) : appUrl;
    }

    public void userRegistered(UserRegisteredEvent event) {
        knock.trigger(workflows.get("user-registered"), Recipient.of(event.userId(), event.email(), event.name()),
                data("name", event.name(), "appUrl", appUrl));
    }

    public void instructorApproved(InstructorApprovedEvent event) {
        knock.trigger(workflows.get("instructor-approved"), Recipient.of(event.userId(), event.email(), event.name()),
                data("name", event.name(), "studioUrl", appUrl + "/instructor"));
    }

    /**
     * The event has only the instructor id (no email), so Knock must already know this person from an earlier
     * email (for example the welcome email). See docs/api/notification-service.md.
     */
    public void courseApproved(CourseApprovedEvent event) {
        knock.trigger(workflows.get("course-approved"), Recipient.idOnly(event.instructorId()),
                data("courseTitle", event.title(), "courseId", event.courseId().toString(), "studioUrl", appUrl + "/instructor"));
    }

    public void orderPaid(OrderPaidEvent event) {
        List<Map<String, Object>> items = event.items().stream()
                .map(item -> data("title", item.courseTitle(), "price", item.price().toPlainString()))
                .toList();
        knock.trigger(workflows.get("order-paid"), Recipient.of(event.userId(), event.email(), event.name()),
                data("name", event.name(), "orderNumber", event.orderNumber(), "total", event.total().toPlainString(),
                        "items", items, "myLearningUrl", appUrl + "/my-learning"));
        notifyInstructors(event);
    }

    /**
     * One "your course was bought" message per instructor, with all of that instructor's courses in the order.
     * The event has only the instructor id (no email), like {@link #courseApproved}. A failure here must not
     * hurt the buyer's receipt, so it is only logged.
     */
    private void notifyInstructors(OrderPaidEvent event) {
        Map<UUID, List<Map<String, Object>>> perInstructor = new LinkedHashMap<>();
        for (OrderPaidEvent.Item item : event.items()) {
            if (item.instructorId() == null) {
                continue;
            }
            perInstructor.computeIfAbsent(item.instructorId(), id -> new java.util.ArrayList<>())
                    .add(data("title", item.courseTitle(), "price", item.price().toPlainString()));
        }
        perInstructor.forEach((instructorId, courses) -> {
            try {
                knock.trigger(workflows.get("course-sold"), Recipient.idOnly(instructorId),
                        data("studentName", event.name(), "orderNumber", event.orderNumber(), "courses", courses,
                                "dashboardUrl", appUrl + "/instructor"));
            } catch (KnockException e) {
                log.warn("Could not tell instructor {} about order {}: {}", instructorId, event.orderNumber(), e.getMessage());
            }
        });
    }

    public void orderCancelled(OrderCancelledEvent event) {
        knock.trigger(workflows.get("order-cancelled"), Recipient.idOnly(event.userId()),
                data("orderId", event.orderId().toString(), "cartUrl", appUrl + "/cart"));
    }

    public void courseCompleted(CourseCompletedEvent event) {
        knock.trigger(workflows.get("course-completed"), Recipient.of(event.userId(), event.email(), null),
                data("courseTitle", event.courseTitle(), "courseId", event.courseId().toString(),
                        "myLearningUrl", appUrl + "/my-learning"));
    }

    /** Pairs of key and value to a map that keeps the order (null values are left out). */
    private static Map<String, Object> data(Object... pairs) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            if (pairs[i + 1] != null) {
                map.put((String) pairs[i], pairs[i + 1]);
            }
        }
        return map;
    }
}
