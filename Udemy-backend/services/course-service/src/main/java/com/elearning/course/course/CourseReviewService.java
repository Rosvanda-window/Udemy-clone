package com.elearning.course.course;

import java.util.List;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.common.event.CourseApprovedEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.common.web.PageResponse;
import com.elearning.course.course.dto.CourseDetailResponse;
import com.elearning.course.course.dto.CourseSummaryResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What an admin does with courses: see the review queue, approve, reject. */
@Service
@Transactional
public class CourseReviewService {

    private static final int MAX_PAGE_SIZE = 100;

    private final CourseRepository courseRepository;
    private final CourseMapper mapper;
    private final OutboxWriter outboxWriter;

    CourseReviewService(CourseRepository courseRepository, CourseMapper mapper, OutboxWriter outboxWriter) {
        this.courseRepository = courseRepository;
        this.mapper = mapper;
        this.outboxWriter = outboxWriter;
    }

    /** The oldest request first, so nobody waits for ever. */
    @Transactional(readOnly = true)
    public PageResponse<CourseSummaryResponse> list(CourseStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by("updatedAt").ascending());
        Page<Course> result = courseRepository.findByStatus(status, pageable);
        List<CourseSummaryResponse> items = mapper.summaries(result.getContent());
        return new PageResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    /** The admin sees the whole course (every lecture and article) before deciding. */
    @Transactional(readOnly = true)
    public CourseDetailResponse get(UUID courseId) {
        return mapper.detail(find(courseId), true, null);
    }

    public CourseDetailResponse approve(UUID courseId) {
        Course course = findInReview(courseId);
        course.approve();
        outboxWriter.write(CourseApprovedEvent.of(course.getId(), course.getInstructorId(), course.getTitle()));
        return mapper.detail(course, true, null);
    }

    public CourseDetailResponse reject(UUID courseId, String reason) {
        Course course = findInReview(courseId);
        course.reject(reason.trim());
        return mapper.detail(course, true, null);
    }

    private Course findInReview(UUID courseId) {
        Course course = find(courseId);
        if (course.getStatus() != CourseStatus.IN_REVIEW) {
            throw ApiException.conflict("COURSE_NOT_IN_REVIEW", "This course is not waiting for review.");
        }
        return course;
    }

    private Course find(UUID courseId) {
        return courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
    }
}
