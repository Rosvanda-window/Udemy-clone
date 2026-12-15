package com.elearning.learning.progress;

import java.util.UUID;

import com.elearning.learning.enrollment.ClassroomResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/progress")
public class ProgressController {

    private final ProgressService service;

    ProgressController(ProgressService service) {
        this.service = service;
    }

    /** Body {@code { "done": true }}. Returns the new state of the course (percent, finished, and so on). */
    @PutMapping("/{courseId}/lectures/{lectureId}")
    public ClassroomResponse mark(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId,
                                  @PathVariable UUID lectureId, @RequestBody ProgressRequest request) {
        return service.mark(jwt, courseId, lectureId, request.done());
    }
}
