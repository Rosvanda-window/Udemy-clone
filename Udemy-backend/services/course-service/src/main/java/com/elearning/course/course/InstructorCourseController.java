package com.elearning.course.course;

import java.util.UUID;

import com.elearning.common.web.PageResponse;
import com.elearning.course.course.dto.CourseDetailResponse;
import com.elearning.course.course.dto.CourseRequest;
import com.elearning.course.course.dto.CourseSummaryResponse;
import com.elearning.course.course.dto.ThumbnailUploadResponse;
import com.elearning.course.course.dto.UploadRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/instructor/courses")
@PreAuthorize("hasRole('INSTRUCTOR')")
public class InstructorCourseController {

    private final InstructorCourseService service;

    InstructorCourseController(InstructorCourseService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CourseDetailResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CourseRequest request) {
        return service.create(jwt, request);
    }

    @GetMapping
    public PageResponse<CourseSummaryResponse> mine(@AuthenticationPrincipal Jwt jwt,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "20") int size) {
        return service.listMine(jwt, page, size);
    }

    @GetMapping("/{id}")
    public CourseDetailResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return service.get(jwt, id);
    }

    @PutMapping("/{id}")
    public CourseDetailResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                @Valid @RequestBody CourseRequest request) {
        return service.update(jwt, id, request);
    }

    @PostMapping("/{id}/thumbnail-upload")
    public ThumbnailUploadResponse thumbnailUpload(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                            @Valid @RequestBody UploadRequest request) {
        return service.createThumbnailUpload(jwt, id, request.contentType());
    }

    @PostMapping("/{id}/submit")
    public CourseDetailResponse submit(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return service.submit(jwt, id);
    }

    @PostMapping("/{id}/unpublish")
    public CourseDetailResponse unpublish(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return service.unpublish(jwt, id);
    }

    @PostMapping("/{id}/publish")
    public CourseDetailResponse republish(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return service.republish(jwt, id);
    }
}
