package com.elearning.user.profile;

import java.util.Objects;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.common.event.UserProfileUpdatedEvent;
import com.elearning.common.event.UserRegisteredEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.user.profile.dto.AvatarUploadResponse;
import com.elearning.user.profile.dto.UpdateProfileRequest;
import com.elearning.user.profile.dto.UserProfileResponse;
import com.elearning.user.storage.AvatarStorage;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class UserProfileService {

    private final UserRepository userRepository;
    private final OutboxWriter outboxWriter;
    private final AvatarStorage avatarStorage;
    private final TransactionTemplate transactionTemplate;

    UserProfileService(UserRepository userRepository,
                       OutboxWriter outboxWriter,
                       AvatarStorage avatarStorage,
                       PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.outboxWriter = outboxWriter;
        this.avatarStorage = avatarStorage;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    /** The first call after sign-up creates the profile from the token. */
    public UserProfileResponse getProfile(Jwt jwt) {
        return toResponse(getOrCreate(jwt), jwt);
    }

    public UserProfileResponse updateProfile(Jwt jwt, UpdateProfileRequest request) {
        User current = getOrCreate(jwt);
        String avatarKey = request.avatarKey();
        if (avatarKey != null && !avatarKey.isBlank() && !avatarStorage.ownsKey(current.getId(), avatarKey)) {
            throw ApiException.badRequest("AVATAR_KEY_INVALID", "That image does not belong to your account.");
        }
        User saved = transactionTemplate.execute(status -> {
            User user = userRepository.findById(current.getId()).orElseThrow();
            String newName = request.name().trim();
            boolean renamed = !newName.equals(user.getName());
            user.updateProfile(newName, blankToNull(request.headline()), blankToNull(request.bio()));
            if (renamed) {
                // Course-service shows the instructor name on every course, so it must hear about the change.
                outboxWriter.write(UserProfileUpdatedEvent.of(user.getId(), newName));
            }
            if (avatarKey != null) {
                user.changeAvatar(blankToNull(avatarKey));
            }
            return user;
        });
        return toResponse(Objects.requireNonNull(saved), jwt);
    }

    public AvatarUploadResponse createAvatarUpload(Jwt jwt, String contentType) {
        User user = getOrCreate(jwt);
        AvatarStorage.UploadTarget target = avatarStorage.presignUpload(user.getId(), contentType);
        return new AvatarUploadResponse(target.uploadUrl(), target.key(), target.contentType(), target.expiresInSeconds());
    }

    /** Finds the profile of the token owner, or creates it (and the user.registered event) once. */
    public User getOrCreate(Jwt jwt) {
        UUID id = UUID.fromString(jwt.getSubject());
        return userRepository.findById(id).orElseGet(() -> createFromToken(id, jwt));
    }

    private User createFromToken(UUID id, Jwt jwt) {
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            throw ApiException.badRequest("EMAIL_MISSING", "Your account has no email address.");
        }
        String name = nameFrom(jwt, email);
        try {
            // The profile and the event are saved together, or not at all.
            User created = transactionTemplate.execute(status -> {
                User user = userRepository.saveAndFlush(User.create(id, email, name));
                outboxWriter.write(UserRegisteredEvent.of(id, email, name));
                return user;
            });
            return Objects.requireNonNull(created);
        } catch (DataIntegrityViolationException e) {
            // Either another first request saved the same profile a moment ago (use it),
            // or this email already belongs to a different account.
            return userRepository.findById(id).orElseThrow(() ->
                    ApiException.conflict("EMAIL_TAKEN", "This email address is already used by another account."));
        }
    }

    private UserProfileResponse toResponse(User user, Jwt jwt) {
        return UserProfileResponse.from(user, Roles.from(jwt), avatarStorage.urlFor(user.getAvatarKey()));
    }

    private static String nameFrom(Jwt jwt, String email) {
        String name = jwt.getClaimAsString("name");
        if (name == null || name.isBlank()) {
            name = jwt.getClaimAsString("preferred_username");
        }
        return (name == null || name.isBlank()) ? email : name;
    }

    private static String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
