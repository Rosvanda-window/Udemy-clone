package com.elearning.learning.internal;

import java.util.UUID;

import com.elearning.learning.enrollment.EnrollmentService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** For other services only (course, order). The gateway never routes /internal/**. */
@RestController
@RequestMapping("/internal/enrollments")
public class InternalEnrollmentController {

    public record EnrollmentCheck(boolean enrolled) {
    }

    private final EnrollmentService service;

    InternalEnrollmentController(EnrollmentService service) {
        this.service = service;
    }

    @GetMapping("/check")
    public EnrollmentCheck check(@RequestParam UUID userId, @RequestParam UUID courseId) {
        return new EnrollmentCheck(service.isEnrolled(userId, courseId));
    }
}
