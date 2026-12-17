package com.elearning.learning.enrollment;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Numbers for the admin overview. Admin only. */
@RestController
@RequestMapping("/api/v1/admin/enrollments")
public class AdminEnrollmentController {

    private static final int MAX_DAYS = 365;

    private final EnrollmentRepository repository;

    AdminEnrollmentController(EnrollmentRepository repository) {
        this.repository = repository;
    }

    public record DayTotal(String date, long count) {
    }

    /** {@code total} is every enrollment ever; {@code perDay} covers the last {@code days} UTC days (today included). */
    public record Stats(long total, List<DayTotal> perDay) {
    }

    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public Stats stats(@RequestParam(defaultValue = "30") int days) {
        int span = Math.min(Math.max(days, 1), MAX_DAYS);
        Instant since = LocalDate.now(ZoneOffset.UTC).minusDays(span - 1L).atStartOfDay().toInstant(ZoneOffset.UTC);
        List<DayTotal> perDay = repository.countPerDaySince(since).stream()
                .map(row -> new DayTotal(row.getDay(), row.getTotal()))
                .toList();
        return new Stats(repository.count(), perDay);
    }
}
