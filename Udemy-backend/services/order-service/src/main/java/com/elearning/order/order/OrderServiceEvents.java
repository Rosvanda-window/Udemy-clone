package com.elearning.order.order;

import com.elearning.common.event.OrderPaidEvent;

/** Lets the events package build the order.paid event without opening OrderService. */
public final class OrderServiceEvents {

    private OrderServiceEvents() {
    }

    public static OrderPaidEvent paid(Order order) {
        return OrderService.paidEvent(order);
    }
}
