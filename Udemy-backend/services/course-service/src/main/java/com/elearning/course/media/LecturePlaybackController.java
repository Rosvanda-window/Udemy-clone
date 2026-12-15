package com.elearning.course.media;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public path (a free preview needs no login). If the visitor sends a valid token, it is used.
 * Without a token, {@code jwt} is null.
 */
@RestController
public class LecturePlaybackController {

    private final PlaybackService playbackService;

    LecturePlaybackController(PlaybackService playbackService) {
        this.playbackService = playbackService;
    }

    @GetMapping("/api/v1/lectures/{id}/playback")
    public PlaybackTokenSigner.PlaybackToken playback(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        return playbackService.playback(id, jwt);
    }
}
