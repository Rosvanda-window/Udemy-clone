package com.elearning.order.order;

import java.util.UUID;

import com.elearning.common.web.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** An admin account does not buy, so it has no orders of its own. */
@RestController
@RequestMapping("/api/v1/orders")
@PreAuthorize("!hasRole('ADMIN')")
public class OrderController {

    private final OrderService service;

    OrderController(OrderService service) {
        this.service = service;
    }

    /** Turns my cart into an order and opens the KHQR payment. */
    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutResponse checkout(@AuthenticationPrincipal Jwt jwt) {
        return service.checkout(jwt);
    }

    /** Enroll now: a free course, no payment. */
    @PostMapping("/free")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse free(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody FreeEnrollRequest request) {
        return service.enrollFree(jwt, request.courseId());
    }

    @GetMapping
    public PageResponse<OrderResponse> history(@AuthenticationPrincipal Jwt jwt,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "20") int size) {
        return service.history(UUID.fromString(jwt.getSubject()), page, size);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return service.get(UUID.fromString(jwt.getSubject()), id);
    }
}
