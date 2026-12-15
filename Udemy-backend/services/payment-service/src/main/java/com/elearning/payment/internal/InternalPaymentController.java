package com.elearning.payment.internal;

import java.util.UUID;

import com.elearning.payment.payment.CreatePaymentRequest;
import com.elearning.payment.payment.PaymentResponse;
import com.elearning.payment.payment.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** For order-service only. The gateway never routes /internal/**; callers send X-Internal-Key. */
@RestController
@RequestMapping("/internal/payments")
public class InternalPaymentController {

    private final PaymentService service;

    InternalPaymentController(PaymentService service) {
        this.service = service;
    }

    /** Creates the payment for an order (or returns the one that already exists for it). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse create(@Valid @RequestBody CreatePaymentRequest request) {
        return service.create(request);
    }

    @GetMapping("/{id}")
    public PaymentResponse get(@PathVariable UUID id) {
        return service.getInternal(id);
    }
}
