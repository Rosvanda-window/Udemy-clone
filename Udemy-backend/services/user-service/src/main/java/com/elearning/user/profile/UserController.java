package com.elearning.user.profile;

import com.elearning.user.profile.dto.AvatarUploadRequest;
import com.elearning.user.profile.dto.AvatarUploadResponse;
import com.elearning.user.profile.dto.UpdateProfileRequest;
import com.elearning.user.profile.dto.UserProfileResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The current user always comes from the token (JWT "sub"), never from the request. */
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserProfileService userProfileService;

    UserController(UserProfileService userProfileService) {
        this.userProfileService = userProfileService;
    }

    @GetMapping("/me")
    public UserProfileResponse me(@AuthenticationPrincipal Jwt jwt) {
        return userProfileService.getProfile(jwt);
    }

    @PutMapping("/me")
    public UserProfileResponse update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateProfileRequest request) {
        return userProfileService.updateProfile(jwt, request);
    }

    @PostMapping("/me/avatar-upload")
    public AvatarUploadResponse avatarUpload(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AvatarUploadRequest request) {
        return userProfileService.createAvatarUpload(jwt, request.contentType());
    }
}
