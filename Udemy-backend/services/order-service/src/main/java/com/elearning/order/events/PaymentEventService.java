package com.elearning.order.events;

import java.util.List;
import java.util.UUID;

import com.elearning.common.event.OrderCancelledEvent;
import com.elearning.common.event.PaymentCompletedEvent;
import com.elearning.common.event.PaymentExpiredEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.order.cart.CartRepository;
import com.elearning.order.order.Order;
import com.elearning.order.order.OrderItem;
import com.elearning.order.order.OrderRepository;
import com.elearning.order.order.OrderServiceEvents;
import com.elearning.order.wishlist.WishlistRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** What a payment result does to an order. Runs inside the listener's transaction. */
@Service
public class PaymentEventService {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventService.class);

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final WishlistRepository wishlistRepository;
    private final OutboxWriter outboxWriter;
    private final int sharePercent;

    PaymentEventService(OrderRepository orderRepository, CartRepository cartRepository,
                        WishlistRepository wishlistRepository, OutboxWriter outboxWriter,
                        @Value("${order.instructor-share-percent:37}") int sharePercent) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.wishlistRepository = wishlistRepository;
        this.outboxWriter = outboxWriter;
        this.sharePercent = sharePercent;
    }

    /**
     * Paid: the order becomes PAID, the instructor earnings are saved, the bought courses leave the cart and
     * the wishlist, and order.paid is published. A second call does nothing.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void paymentCompleted(PaymentCompletedEvent event) {
        Order order = orderRepository.findByIdForUpdate(event.orderId()).orElse(null);
        if (order == null) {
            log.error("payment.completed for an unknown order {}", event.orderId());
            return;
        }
        if (order.isPaid()) {
            return;
        }
        if (order.isCancelled()) {
            // The money arrived after we gave up on the payment. The learner paid, so the learner gets the courses.
            log.warn("Order {} was CANCELLED but its payment completed. Marking it PAID.", order.getOrderNumber());
        }
        order.markPaid(event.paidAt(), sharePercent);
        List<UUID> courseIds = order.getItems().stream().map(OrderItem::getCourseId).toList();
        cartRepository.removeAll(order.getUserId(), courseIds);
        wishlistRepository.removeAll(order.getUserId(), courseIds);
        outboxWriter.write(OrderServiceEvents.paid(order));
    }

    /** The QR code expired: a pending order becomes CANCELLED and order.cancelled is published. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void paymentExpired(PaymentExpiredEvent event) {
        Order order = orderRepository.findByIdForUpdate(event.orderId()).orElse(null);
        if (order == null) {
            log.error("payment.expired for an unknown order {}", event.orderId());
            return;
        }
        if (!order.isPending()) {
            return;
        }
        order.cancel();
        outboxWriter.write(OrderCancelledEvent.of(order.getId(), order.getUserId()));
    }
}
