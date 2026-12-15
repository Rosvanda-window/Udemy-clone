package com.elearning.user.instructor;

import java.util.UUID;

import com.elearning.common.web.PageResponse;
import com.elearning.user.instructor.dto.ApplicationResponse;
import com.elearning.user.instructor.dto.ApplyRequest;
import com.elearning.user.instructor.dto.RejectRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/instructor-applications")
public class InstructorApplicationController {

    private final InstructorApplicationService service;

    InstructorApplicationController(InstructorApplicationService service) {
        this.service = service;
    }

    /** Any signed-in learner can apply. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationResponse apply(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ApplyRequest request) {
        return service.apply(jwt, request);
    }

    /** My newest application. 204 No Content if I never applied. */
    @GetMapping("/me")
    public ResponseEntity<ApplicationResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return service.latestFor(jwt)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<ApplicationResponse> list(
            @RequestParam(required = false) ApplicationStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.list(status, page, size);
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ApplicationResponse approve(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        return service.approve(id, jwt);
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ApplicationResponse reject(@PathVariable UUID id, @Valid @RequestBody RejectRequest request,
                               @AuthenticationPrincipal Jwt jwt) {
        return service.reject(id, request.reason(), jwt);
    }
}
