package com.elearning.payment.payment;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** What the frontend and order-service see. The QR is the text to draw. */
public record PaymentResponse(
        UUID id,
        UUID orderId,
        String orderNumber,
        PaymentStatus status,
        BigDecimal amount,
        String qr,
        String merchantName,
        Instant expiresAt,
        Instant paidAt
) {
}
