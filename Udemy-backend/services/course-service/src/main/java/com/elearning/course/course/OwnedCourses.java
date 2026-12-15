package com.elearning.course.course;

import java.util.UUID;

import com.elearning.common.error.ApiException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/** Finds a course and checks that the signed-in instructor owns it. */
@Component
public class OwnedCourses {

    private final CourseRepository courseRepository;

    OwnedCourses(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    /** 404 if the course does not exist, 403 if it belongs to another instructor. */
    public Course requireOwned(UUID courseId, Jwt jwt) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
        if (!course.getInstructorId().equals(UUID.fromString(jwt.getSubject()))) {
            throw ApiException.forbidden("NOT_COURSE_OWNER", "You can only change your own courses.");
        }
        return course;
    }

    /** Same as {@link #requireOwned}, and the course must not be waiting for review. */
    public Course requireEditable(UUID courseId, Jwt jwt) {
        Course course = requireOwned(courseId, jwt);
        if (course.getStatus() == CourseStatus.IN_REVIEW) {
            throw ApiException.conflict("COURSE_IN_REVIEW",
                    "Your course is being reviewed. You can edit it again after the review.");
        }
        return course;
    }
}
