package com.elearning.course.events;

import com.elearning.common.event.EnrollmentCreatedEvent;
import com.elearning.common.event.EventRoutingKeys;
import com.elearning.common.event.ReviewCreatedEvent;
import com.elearning.common.event.ReviewUpdatedEvent;
import com.elearning.common.event.UserProfileUpdatedEvent;
import com.elearning.common.idempotency.ProcessedEventGuard;
import com.elearning.common.messaging.EventMessages;
import com.elearning.common.outbox.OutboxPublisher;
import com.elearning.course.course.Course;
import com.elearning.course.course.CourseRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** Keeps the student count and the rating summary of each course. Safe to receive the same event twice. */
@Component
public class CourseEventListener {

    private static final Logger log = LoggerFactory.getLogger(CourseEventListener.class);

    private final CourseRepository courseRepository;
    private final ProcessedEventGuard guard;
    private final JsonMapper jsonMapper;

    CourseEventListener(CourseRepository courseRepository, ProcessedEventGuard guard, JsonMapper jsonMapper) {
        this.courseRepository = courseRepository;
        this.guard = guard;
        this.jsonMapper = jsonMapper;
    }

    @RabbitListener(queues = RabbitTopology.QUEUE)
    @Transactional
    public void on(Message message) {
        Object type = message.getMessageProperties().getHeader(OutboxPublisher.EVENT_TYPE_HEADER);
        if (EventRoutingKeys.ENROLLMENT_CREATED.equals(type)) {
            enrollmentCreated(EventMessages.read(jsonMapper, message, EnrollmentCreatedEvent.class));
        } else if (EventRoutingKeys.REVIEW_CREATED.equals(type)) {
            reviewCreated(EventMessages.read(jsonMapper, message, ReviewCreatedEvent.class));
        } else if (EventRoutingKeys.REVIEW_UPDATED.equals(type)) {
            reviewUpdated(EventMessages.read(jsonMapper, message, ReviewUpdatedEvent.class));
        } else if (EventRoutingKeys.USER_PROFILE_UPDATED.equals(type)) {
            userProfileUpdated(EventMessages.read(jsonMapper, message, UserProfileUpdatedEvent.class));
        } else {
            log.warn("Ignoring a message of unknown type {}", type);
        }
    }

    void enrollmentCreated(EnrollmentCreatedEvent event) {
        if (!guard.firstTime(event)) {
            return;
        }
        if (courseRepository.incrementStudentCount(event.courseId()) == 0) {
            log.warn("enrollment.created for unknown course {}", event.courseId());
        }
    }

    void userProfileUpdated(UserProfileUpdatedEvent event) {
        if (!guard.firstTime(event)) {
            return;
        }
        courseRepository.renameInstructor(event.userId(), event.name());
    }

    void reviewCreated(ReviewCreatedEvent event) {
        if (!guard.firstTime(event)) {
            return;
        }
        lock(event.courseId()).addRating(event.rating());
    }

    void reviewUpdated(ReviewUpdatedEvent event) {
        if (!guard.firstTime(event)) {
            return;
        }
        lock(event.courseId()).replaceRating(event.previousRating(), event.rating());
    }

    private Course lock(java.util.UUID courseId) {
        return courseRepository.findByIdForUpdate(courseId)
                .orElseThrow(() -> new IllegalStateException("Review event for unknown course " + courseId));
    }
}
