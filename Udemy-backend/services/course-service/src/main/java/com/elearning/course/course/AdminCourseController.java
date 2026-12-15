package com.elearning.course.course;

import java.util.UUID;

import com.elearning.common.web.PageResponse;
import com.elearning.course.course.dto.CourseDetailResponse;
import com.elearning.course.course.dto.CourseSummaryResponse;
import com.elearning.course.course.dto.RejectRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/courses")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCourseController {

    private final CourseReviewService service;

    AdminCourseController(CourseReviewService service) {
        this.service = service;
    }

    /** The review queue. {@code status} defaults to IN_REVIEW. */
    @GetMapping
    public PageResponse<CourseSummaryResponse> list(
            @RequestParam(defaultValue = "IN_REVIEW") CourseStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.list(status, page, size);
    }

    @GetMapping("/{id}")
    public CourseDetailResponse get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping("/{id}/approve")
    public CourseDetailResponse approve(@PathVariable UUID id) {
        return service.approve(id);
    }

    @PostMapping("/{id}/reject")
    public CourseDetailResponse reject(@PathVariable UUID id, @Valid @RequestBody RejectRequest request) {
        return service.reject(id, request.reason());
    }
}
