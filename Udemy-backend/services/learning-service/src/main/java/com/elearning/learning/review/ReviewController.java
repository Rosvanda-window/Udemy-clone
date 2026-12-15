package com.elearning.learning.review;

import java.util.UUID;

import com.elearning.common.web.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/courses/{courseId}/reviews")
public class ReviewController {

    private final ReviewService service;

    ReviewController(ReviewService service) {
        this.service = service;
    }

    /** Public: the reviews of a course, newest first. */
    @GetMapping
    public PageResponse<ReviewResponse> list(@PathVariable UUID courseId,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "10") int size) {
        return service.list(courseId, page, size);
    }

    /** My review of this course, or 204 if I have not written one. */
    @GetMapping("/me")
    public ResponseEntity<ReviewResponse> mine(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId) {
        return service.mine(UUID.fromString(jwt.getSubject()), courseId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    /** Creates or edits my review. */
    @PutMapping("/me")
    public ReviewResponse save(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId,
                               @Valid @RequestBody ReviewRequest request) {
        return service.save(jwt, courseId, request);
    }
}
