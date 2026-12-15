package com.elearning.payment.internal;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.payment.bakong.BakongClient;
import com.elearning.payment.payment.Payment;
import com.elearning.payment.payment.PaymentProcessor;
import com.elearning.payment.payment.PaymentRepository;
import com.elearning.payment.payment.PaymentResponse;
import com.elearning.payment.payment.PaymentService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * ONLY when {@code payment.dev-simulation-enabled=true}: pretends Bakong said "paid", so a demo or an
 * end-to-end test works without a real bank transfer. The class does not exist at all when the flag is false.
 */
@RestController
@RequestMapping("/internal/payments")
@ConditionalOnProperty(name = "payment.dev-simulation-enabled", havingValue = "true")
public class DevSimulationController {

    private final PaymentRepository repository;
    private final PaymentProcessor processor;
    private final PaymentService service;

    DevSimulationController(PaymentRepository repository, PaymentProcessor processor, PaymentService service) {
        this.repository = repository;
        this.processor = processor;
        this.service = service;
    }

    @PostMapping("/{id}/simulate-paid")
    public PaymentResponse simulatePaid(@PathVariable UUID id) {
        Payment payment = repository.findById(id)
                .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "We could not find this payment."));
        BigDecimal amount = payment.getAmount();
        processor.apply(id, new BakongClient.PaidTransaction(payment.getMd5(), "SIMULATED-" + id, amount, "USD", Instant.now()), Instant.now());
        return service.getInternal(id);
    }
}
