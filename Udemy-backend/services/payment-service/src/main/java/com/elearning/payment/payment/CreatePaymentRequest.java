package com.elearning.payment.payment;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** order-service asks for a payment. orderNumber becomes the KHQR bill number (25 characters at most). */
public record CreatePaymentRequest(
        @NotNull UUID orderId,
        @NotBlank @Size(max = 25) String orderNumber,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
        @NotNull UUID userId
) {
}
