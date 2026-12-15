package com.elearning.order.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** An order as the buyer (and the admin) sees it. The instructor earnings are not part of it. */
public record OrderResponse(
        UUID id,
        String orderNumber,
        OrderStatus status,
        BigDecimal total,
        UUID paymentId,
        UUID userId,
        String buyerName,
        String buyerEmail,
        Instant createdAt,
        Instant paidAt,
        List<Item> items
) {

    public record Item(UUID courseId, String title, BigDecimal price) {
    }

    static OrderResponse from(Order order) {
        return new OrderResponse(order.getId(), order.getOrderNumber(), order.getStatus(), order.getTotal(),
                order.getPaymentId(), order.getUserId(), order.getBuyerName(), order.getBuyerEmail(),
                order.getCreatedAt(), order.getPaidAt(),
                order.getItems().stream().map(i -> new Item(i.getCourseId(), i.getCourseTitle(), i.getPrice())).toList());
    }
}
