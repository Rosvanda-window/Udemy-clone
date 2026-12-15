package com.elearning.order.order;

import com.elearning.order.client.PaymentServiceClient;

/** The new order and its KHQR payment. The frontend draws {@code payment.qr} and polls the payment. */
public record CheckoutResponse(OrderResponse order, PaymentServiceClient.PaymentInfo payment) {
}
