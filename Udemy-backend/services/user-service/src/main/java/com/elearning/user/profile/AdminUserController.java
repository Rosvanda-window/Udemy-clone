package com.elearning.user.profile;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.elearning.common.web.PageResponse;
import com.elearning.user.keycloak.KeycloakAdminClient;
import com.elearning.user.profile.dto.UserSummaryResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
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

    private static final Logger log = LoggerFactory.getLogger(AdminUserController.class);
    private static final int MAX_PAGE_SIZE = 100;

    private final UserRepository userRepository;
    private final KeycloakAdminClient keycloak;

    AdminUserController(UserRepository userRepository, KeycloakAdminClient keycloak) {
        this.userRepository = userRepository;
        this.keycloak = keycloak;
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
        Page<User> users = userRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(q, q, pageable);
        // Roles live in Keycloak. If it does not answer, the list still works, just without roles.
        Set<UUID> admins = idsWithRole("ADMIN");
        Set<UUID> instructors = idsWithRole("INSTRUCTOR");
        return PageResponse.from(users, user -> UserSummaryResponse.from(user, rolesOf(user.getId(), admins, instructors)));
    }

    private Set<UUID> idsWithRole(String role) {
        try {
            return keycloak.userIdsWithRealmRole(role);
        } catch (RuntimeException e) {
            log.warn("Could not read the {} users from Keycloak: {}", role, e.getMessage());
            return null;
        }
    }

    private static List<String> rolesOf(UUID id, Set<UUID> admins, Set<UUID> instructors) {
        if (admins == null || instructors == null) {
            return List.of();
        }
        if (admins.contains(id)) {
            return List.of("ADMIN");
        }
        return instructors.contains(id) ? List.of("INSTRUCTOR") : List.of("LEARNER");
    }
}
