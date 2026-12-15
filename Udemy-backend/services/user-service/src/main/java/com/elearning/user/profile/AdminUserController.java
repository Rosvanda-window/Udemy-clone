package com.elearning.user.profile;

import com.elearning.common.web.PageResponse;
import com.elearning.user.profile.dto.UserSummaryResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class AdminUserController {

    private static final int MAX_PAGE_SIZE = 100;

    private final UserRepository userRepository;

    AdminUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /** Admin only, view only. {@code q} searches name and email. Newest first. */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<UserSummaryResponse> list(
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by("createdAt").descending());
        return PageResponse.from(
                userRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(q, q, pageable),
                UserSummaryResponse::from);
    }
}
