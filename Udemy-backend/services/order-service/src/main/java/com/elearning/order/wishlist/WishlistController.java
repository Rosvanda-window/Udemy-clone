package com.elearning.order.wishlist;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** An admin account does not buy or learn, so it has no wishlist. */
@RestController
@RequestMapping("/api/v1/wishlist")
@PreAuthorize("!hasRole('ADMIN')")
public class WishlistController {

    private final WishlistService service;

    WishlistController(WishlistService service) {
        this.service = service;
    }

    @GetMapping
    public List<WishlistItemResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(UUID.fromString(jwt.getSubject()));
    }

    @PutMapping("/{courseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId) {
        service.add(UUID.fromString(jwt.getSubject()), courseId);
    }

    @DeleteMapping("/{courseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId) {
        service.remove(UUID.fromString(jwt.getSubject()), courseId);
    }
}
