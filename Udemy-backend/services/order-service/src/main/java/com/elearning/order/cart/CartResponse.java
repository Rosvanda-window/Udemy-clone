package com.elearning.order.cart;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record CartResponse(List<Item> items, BigDecimal total) {

    public record Item(UUID courseId, String slug, String title, String instructorName, BigDecimal price) {
    }
}
