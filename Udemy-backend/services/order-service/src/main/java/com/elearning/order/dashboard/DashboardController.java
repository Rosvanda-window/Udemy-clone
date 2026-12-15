package com.elearning.order.dashboard;

import java.util.List;
import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/instructor/dashboard")
@PreAuthorize("hasRole('INSTRUCTOR')")
public class DashboardController {

    private final DashboardService service;

    DashboardController(DashboardService service) {
        this.service = service;
    }

    /** Total students, sales, revenue and my earnings. */
    @GetMapping("/summary")
    public DashboardService.Summary summary(@AuthenticationPrincipal Jwt jwt) {
        return service.summary(UUID.fromString(jwt.getSubject()));
    }

    @GetMapping("/courses")
    public List<DashboardService.CourseSales> courses(@AuthenticationPrincipal Jwt jwt) {
        return service.perCourse(UUID.fromString(jwt.getSubject()));
    }

    /** Sales and earnings per day. {@code days} is 1 to 365, default 30. */
    @GetMapping("/sales-over-time")
    public List<DashboardService.DailySales> overTime(@AuthenticationPrincipal Jwt jwt,
                                                      @RequestParam(defaultValue = "30") int days) {
        return service.overTime(UUID.fromString(jwt.getSubject()), days);
    }
}
