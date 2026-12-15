package com.elearning.user.profile;

import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.user.profile.dto.PublicProfileResponse;
import com.elearning.user.storage.AvatarStorage;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** For other services only. The gateway never routes /internal/**; callers send X-Internal-Key. */
@RestController
@RequestMapping("/internal/users")
public class InternalUserController {

    private final UserRepository userRepository;
    private final AvatarStorage avatarStorage;

    InternalUserController(UserRepository userRepository, AvatarStorage avatarStorage) {
        this.userRepository = userRepository;
        this.avatarStorage = avatarStorage;
    }

    @GetMapping("/{id}/public-profile")
    public PublicProfileResponse publicProfile(@PathVariable UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "We could not find this user."));
        return new PublicProfileResponse(user.getName(), user.getHeadline(), user.getBio(),
                avatarStorage.urlFor(user.getAvatarKey()));
    }
}
