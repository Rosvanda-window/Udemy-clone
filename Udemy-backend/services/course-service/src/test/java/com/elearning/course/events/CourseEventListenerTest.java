package com.elearning.course.events;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;

import com.elearning.common.event.EnrollmentCreatedEvent;
import com.elearning.common.event.EventRoutingKeys;
import com.elearning.common.event.ReviewCreatedEvent;
import com.elearning.common.event.ReviewUpdatedEvent;
import com.elearning.common.event.UserProfileUpdatedEvent;
import com.elearning.course.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.json.JsonMapper;

class CourseEventListenerTest extends AbstractIntegrationTest {

    @Autowired
    CourseEventListener listener;

    @Autowired
    JsonMapper jsonMapper;

    private UUID insertCourse() {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into courses (id, slug, instructor_id, instructor_name, title, level, language, price, status,
                                     created_at, updated_at)
                values (?, ?, ?, 'Teacher', 'Event course', 'ALL_LEVELS', 'English', 10, 'PUBLISHED', now(), now())
                """, id, "event-" + id, UUID.randomUUID());
        return id;
    }

    private Message message(String routingKey, Object event) {
        return MessageBuilder.withBody(jsonMapper.writeValueAsBytes(event))
                .setContentType("application/json")
                .setHeader("eventType", routingKey)
                .build();
    }

    private int students(UUID id) {
        return jdbc.queryForObject("select student_count from courses where id = ?", Integer.class, id);
    }

    @Test
    void enrollmentCountsOneStudentEvenIfDeliveredTwice() {
        UUID courseId = insertCourse();
        Message message = message(EventRoutingKeys.ENROLLMENT_CREATED, EnrollmentCreatedEvent.of(courseId, UUID.randomUUID()));
        listener.on(message);
        listener.on(message);
        assertThat(students(courseId)).isEqualTo(1);
    }

    @Test
    void renamingAnInstructorUpdatesTheirCourses() {
        UUID instructorId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        jdbc.update("""
                insert into courses (id, slug, instructor_id, instructor_name, title, level, language, price, status,
                                     created_at, updated_at)
                values (?, ?, ?, 'Old Name', 'Renamed course', 'ALL_LEVELS', 'English', 10, 'PUBLISHED', now(), now())
                """, courseId, "rename-" + courseId, instructorId);
        listener.on(message(EventRoutingKeys.USER_PROFILE_UPDATED, UserProfileUpdatedEvent.of(instructorId, "New Name")));
        String name = jdbc.queryForObject("select instructor_name from courses where id = ?", String.class, courseId);
        assertThat(name).isEqualTo("New Name");
    }

    @Test
    void reviewsChangeTheRatingSummary() {
        UUID courseId = insertCourse();
        listener.on(message(EventRoutingKeys.REVIEW_CREATED, ReviewCreatedEvent.of(courseId, 5)));
        listener.on(message(EventRoutingKeys.REVIEW_CREATED, ReviewCreatedEvent.of(courseId, 3)));
        assertThat(jdbc.queryForObject("select rating_average from courses where id = ?", java.math.BigDecimal.class, courseId))
                .isEqualByComparingTo("4.00");

        listener.on(message(EventRoutingKeys.REVIEW_UPDATED, ReviewUpdatedEvent.of(courseId, 1, 3)));
        assertThat(jdbc.queryForObject("select rating_average from courses where id = ?", java.math.BigDecimal.class, courseId))
                .isEqualByComparingTo("3.00");
        assertThat(jdbc.queryForObject("select rating_count from courses where id = ?", Integer.class, courseId)).isEqualTo(2);
    }
}
