package com.elearning.learning.enrollment;

import java.util.UUID;

import com.elearning.common.web.PageResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/enrollments")
public class EnrollmentController {

    private final EnrollmentService service;

    EnrollmentController(EnrollmentService service) {
        this.service = service;
    }

    /** "My learning": my courses with progress, newest first. */
    @GetMapping("/me")
    public PageResponse<MyCourseResponse> mine(@AuthenticationPrincipal Jwt jwt,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "20") int size) {
        return service.myCourses(UUID.fromString(jwt.getSubject()), page, size);
    }

    /** The player state for one course. 404 NOT_ENROLLED if I do not own it. */
    @GetMapping("/{courseId}")
    public ClassroomResponse classroom(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId) {
        return service.classroom(UUID.fromString(jwt.getSubject()), courseId);
    }

    /** The learner opened this lecture. */
    @PutMapping("/{courseId}/last-lecture/{lectureId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void lastLecture(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId, @PathVariable UUID lectureId) {
        service.rememberLecture(UUID.fromString(jwt.getSubject()), courseId, lectureId);
    }
}
