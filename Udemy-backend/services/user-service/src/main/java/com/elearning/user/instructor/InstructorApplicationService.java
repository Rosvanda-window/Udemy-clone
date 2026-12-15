package com.elearning.user.instructor;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.elearning.common.error.ApiException;
import com.elearning.common.event.InstructorApprovedEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.common.web.PageResponse;
import com.elearning.user.instructor.dto.ApplicationResponse;
import com.elearning.user.instructor.dto.ApplyRequest;
import com.elearning.user.keycloak.KeycloakAdminClient;
import com.elearning.user.profile.Roles;
import com.elearning.user.profile.User;
import com.elearning.user.profile.UserProfileService;
import com.elearning.user.profile.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class InstructorApplicationService {

    private static final int MAX_PAGE_SIZE = 100;

    private final InstructorApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final UserProfileService userProfileService;
    private final KeycloakAdminClient keycloak;
    private final OutboxWriter outboxWriter;
    private final TransactionTemplate transactionTemplate;

    InstructorApplicationService(InstructorApplicationRepository applicationRepository,
                                 UserRepository userRepository,
                                 UserProfileService userProfileService,
                                 KeycloakAdminClient keycloak,
                                 OutboxWriter outboxWriter,
                                 PlatformTransactionManager transactionManager) {
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.userProfileService = userProfileService;
        this.keycloak = keycloak;
        this.outboxWriter = outboxWriter;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public ApplicationResponse apply(Jwt jwt, ApplyRequest request) {
        if (Roles.from(jwt).contains(Roles.INSTRUCTOR)) {
            throw ApiException.conflict("ALREADY_INSTRUCTOR", "You're already an instructor.");
        }
        User user = userProfileService.getOrCreate(jwt);
        if (applicationRepository.existsByUserIdAndStatus(user.getId(), ApplicationStatus.PENDING)) {
            throw alreadyApplied();
        }
        try {
            InstructorApplication saved = applicationRepository.saveAndFlush(InstructorApplication.create(
                    user.getId(), request.headline().trim(), request.bio().trim(), request.expertise().trim()));
            return toResponse(saved, user);
        } catch (DataIntegrityViolationException e) {
            // Two clicks at the same time: the database allows only one PENDING application per person.
            throw alreadyApplied();
        }
    }

    /** The newest application of the signed-in user, or empty if they never applied. */
    public Optional<ApplicationResponse> latestFor(Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return applicationRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                .map(application -> toResponse(application, userRepository.findById(userId).orElse(null)));
    }

    /** Admin list. {@code status} is optional (null = all). The newest comes first. */
    public PageResponse<ApplicationResponse> list(ApplicationStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by("createdAt").descending());
        Page<InstructorApplication> result = status == null
                ? applicationRepository.findAll(pageable)
                : applicationRepository.findByStatus(status, pageable);

        List<UUID> userIds = result.getContent().stream().map(InstructorApplication::getUserId).distinct().toList();
        Map<UUID, User> users = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return PageResponse.from(result, application -> toResponse(application, users.get(application.getUserId())));
    }

    public ApplicationResponse approve(UUID applicationId, Jwt adminJwt) {
        InstructorApplication application = findPending(applicationId);
        // Keycloak first. Adding a role twice is harmless, so if the database step fails the admin can just retry.
        keycloak.addRealmRole(application.getUserId(), Roles.INSTRUCTOR);

        UUID adminId = UUID.fromString(adminJwt.getSubject());
        return Objects.requireNonNull(transactionTemplate.execute(status -> {
            InstructorApplication locked = lockPending(applicationId);
            User user = userRepository.findById(locked.getUserId()).orElseThrow();
            locked.approve(adminId);
            outboxWriter.write(InstructorApprovedEvent.of(user.getId(), user.getEmail(), user.getName()));
            return toResponse(locked, user);
        }));
    }

    public ApplicationResponse reject(UUID applicationId, String reason, Jwt adminJwt) {
        findPending(applicationId);
        UUID adminId = UUID.fromString(adminJwt.getSubject());
        return Objects.requireNonNull(transactionTemplate.execute(status -> {
            InstructorApplication locked = lockPending(applicationId);
            locked.reject(adminId, reason.trim());
            return toResponse(locked, userRepository.findById(locked.getUserId()).orElse(null));
        }));
    }

    private InstructorApplication findPending(UUID applicationId) {
        InstructorApplication application = applicationRepository.findById(applicationId)
                .orElseThrow(InstructorApplicationService::notFound);
        if (application.getStatus() != ApplicationStatus.PENDING) {
            throw alreadyReviewed();
        }
        return application;
    }

    private InstructorApplication lockPending(UUID applicationId) {
        InstructorApplication locked = applicationRepository.findByIdForUpdate(applicationId)
                .orElseThrow(InstructorApplicationService::notFound);
        if (locked.getStatus() != ApplicationStatus.PENDING) {
            throw alreadyReviewed();
        }
        return locked;
    }

    private static ApplicationResponse toResponse(InstructorApplication a, User user) {
        return new ApplicationResponse(
                a.getId(),
                a.getUserId(),
                user == null ? null : user.getName(),
                user == null ? null : user.getEmail(),
                a.getHeadline(),
                a.getBio(),
                a.getExpertise(),
                a.getStatus(),
                a.getReason(),
                a.getCreatedAt());
    }

    private static ApiException alreadyApplied() {
        return ApiException.conflict("ALREADY_APPLIED", "Your application is already waiting for review.");
    }

    private static ApiException alreadyReviewed() {
        return ApiException.conflict("ALREADY_REVIEWED", "This application was already reviewed.");
    }

    private static ApiException notFound() {
        return ApiException.notFound("APPLICATION_NOT_FOUND", "We could not find this application.");
    }
}
