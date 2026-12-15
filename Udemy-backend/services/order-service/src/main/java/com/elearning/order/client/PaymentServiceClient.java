package com.elearning.order.client;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import com.elearning.common.web.InternalClientFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Asks payment-service to open a KHQR payment for an order. */
@Component
public class PaymentServiceClient {

    /** The payment as payment-service describes it. {@code qr} is the text the frontend draws. */
    public record PaymentInfo(UUID id, UUID orderId, String orderNumber, String status, BigDecimal amount,
                              String qr, String merchantName, Instant expiresAt, Instant paidAt) {
    }

    private record CreatePayment(UUID orderId, String orderNumber, BigDecimal amount, UUID userId) {
    }

    private final RestClient http;

    PaymentServiceClient(InternalClientFactory clients, @Value("${order.payment-timeout-seconds:5}") long timeoutSeconds) {
        this.http = clients.forService("payment-service", Duration.ofSeconds(timeoutSeconds));
    }

    /**
     * @throws RuntimeException if payment-service does not answer in time or fails. The caller then cancels the order.
     */
    public PaymentInfo create(UUID orderId, String orderNumber, BigDecimal amount, UUID userId) {
        PaymentInfo payment = http.post().uri("/internal/payments")
                .body(new CreatePayment(orderId, orderNumber, amount, userId))
                .retrieve().body(PaymentInfo.class);
        if (payment == null) {
            throw new IllegalStateException("payment-service gave an empty answer");
        }
        return payment;
    }

    public PaymentInfo get(UUID paymentId) {
        PaymentInfo payment = http.get().uri("/internal/payments/{id}", paymentId).retrieve().body(PaymentInfo.class);
        if (payment == null) {
            throw new IllegalStateException("payment-service gave an empty answer");
        }
        return payment;
    }
}
