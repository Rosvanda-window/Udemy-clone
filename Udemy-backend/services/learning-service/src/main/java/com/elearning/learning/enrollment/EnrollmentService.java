package com.elearning.learning.enrollment;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.elearning.common.error.ApiException;
import com.elearning.common.event.EnrollmentCreatedEvent;
import com.elearning.common.event.OrderPaidEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.common.web.PageResponse;
import com.elearning.learning.client.CourseServiceClient;
import com.elearning.learning.progress.ProgressCalculator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class EnrollmentService {

    private static final Logger log = LoggerFactory.getLogger(EnrollmentService.class);
    private static final int MAX_PAGE_SIZE = 50;

    private final EnrollmentRepository enrollmentRepository;
    private final LectureCompletionRepository completionRepository;
    private final CourseServiceClient courseClient;
    private final OutboxWriter outboxWriter;

    EnrollmentService(EnrollmentRepository enrollmentRepository,
                      LectureCompletionRepository completionRepository,
                      CourseServiceClient courseClient,
                      OutboxWriter outboxWriter) {
        this.enrollmentRepository = enrollmentRepository;
        this.completionRepository = completionRepository;
        this.courseClient = courseClient;
        this.outboxWriter = outboxWriter;
    }

    /** One enrollment for each course in the paid order. A course the learner already has is skipped. */
    public void enrollFromOrder(OrderPaidEvent event) {
        for (OrderPaidEvent.Item item : event.items()) {
            if (enrollmentRepository.existsByUserIdAndCourseId(event.userId(), item.courseId())) {
                log.info("{} is already enrolled in {}", event.userId(), item.courseId());
                continue;
            }
            enrollmentRepository.save(Enrollment.create(event.userId(), item.courseId()));
            outboxWriter.write(EnrollmentCreatedEvent.of(item.courseId(), event.userId()));
        }
    }

    @Transactional(readOnly = true)
    public boolean isEnrolled(UUID userId, UUID courseId) {
        return enrollmentRepository.existsByUserIdAndCourseId(userId, courseId);
    }

    @Transactional(readOnly = true)
    public PageResponse<MyCourseResponse> myCourses(UUID userId, int page, int size) {
        Page<Enrollment> result = enrollmentRepository.findByUserId(userId,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), Sort.by(Sort.Direction.DESC, "createdAt")));
        Map<UUID, CourseServiceClient.CourseInfo> courses = courseClient
                .courses(result.getContent().stream().map(Enrollment::getCourseId).toList()).stream()
                .collect(Collectors.toMap(CourseServiceClient.CourseInfo::id, Function.identity()));

        List<MyCourseResponse> items = result.getContent().stream()
                .filter(enrollment -> courses.containsKey(enrollment.getCourseId()))
                .map(enrollment -> {
                    CourseServiceClient.CourseInfo course = courses.get(enrollment.getCourseId());
                    ProgressCalculator.Progress progress = progressOf(enrollment);
                    return new MyCourseResponse(course.id(), course.slug(), course.title(), course.instructorName(),
                            progress.percent(), enrollment.isCompleted(), enrollment.getLastLectureId(),
                            enrollment.getCreatedAt(), enrollment.getCompletedAt());
                })
                .toList();
        return new PageResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public ClassroomResponse classroom(UUID userId, UUID courseId) {
        Enrollment enrollment = require(userId, courseId);
        ProgressCalculator.Progress progress = progressOf(enrollment);
        return new ClassroomResponse(courseId, progress.completed(), enrollment.getLastLectureId(), progress.percent(),
                enrollment.isCompleted(), enrollment.isCompleted());
    }

    /** Remembers the lecture the learner opened, so "continue" can jump back to it. */
    public void rememberLecture(UUID userId, UUID courseId, UUID lectureId) {
        Enrollment enrollment = require(userId, courseId);
        if (!courseClient.readyLectureIds(courseId).contains(lectureId)) {
            throw ApiException.notFound("LECTURE_NOT_FOUND", "We could not find this lecture.");
        }
        enrollment.visit(lectureId);
    }

    Enrollment require(UUID userId, UUID courseId) {
        return enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseThrow(() -> ApiException.notFound("NOT_ENROLLED", "You are not enrolled in this course."));
    }

    private ProgressCalculator.Progress progressOf(Enrollment enrollment) {
        Set<UUID> ready = courseClient.readyLectureIds(enrollment.getCourseId());
        return ProgressCalculator.calculate(ready, completionRepository.lectureIds(enrollment.getId()));
    }
}
