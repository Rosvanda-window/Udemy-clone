package com.elearning.order.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

/** PENDING_PAYMENT, then PAID or CANCELLED. A free course makes an order that is PAID from the start. */
@Entity
@Table(name = "orders")
public class Order {

    @Id
    private UUID id;

    @Column(name = "order_number", nullable = false, updatable = false)
    private String orderNumber;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "buyer_email", nullable = false, updatable = false)
    private String buyerEmail;

    @Column(name = "buyer_name", nullable = false, updatable = false)
    private String buyerName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    @Column(nullable = false, updatable = false)
    private BigDecimal total;

    @Column(name = "payment_id")
    private UUID paymentId;

    @Column(name = "instructor_share_percent")
    private Integer instructorSharePercent;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "order_id", nullable = false)
    private List<OrderItem> items = new ArrayList<>();

    /** JPA needs an empty constructor. */
    protected Order() {
    }

    /** A new order waiting for payment. {@code lines} are (course, title, instructor, price). */
    public static Order pending(String orderNumber, UUID userId, String email, String name, List<Line> lines) {
        Order order = base(orderNumber, userId, email, name, lines, OrderStatus.PENDING_PAYMENT);
        return order;
    }

    /** An order for a free course: PAID at once, total 0, and no earning. */
    public static Order freeEnrollment(String orderNumber, UUID userId, String email, String name, Line line, int sharePercent) {
        Order order = base(orderNumber, userId, email, name, List.of(line), OrderStatus.PAID);
        order.paidAt = order.createdAt;
        order.applyShare(sharePercent);
        return order;
    }

    public record Line(UUID courseId, String title, UUID instructorId, BigDecimal price) {
    }

    private static Order base(String orderNumber, UUID userId, String email, String name, List<Line> lines, OrderStatus status) {
        Order order = new Order();
        order.id = UUID.randomUUID();
        order.orderNumber = orderNumber;
        order.userId = userId;
        order.buyerEmail = email;
        order.buyerName = name;
        order.status = status;
        BigDecimal total = BigDecimal.ZERO;
        for (Line line : lines) {
            order.items.add(OrderItem.of(line.courseId(), line.title(), line.instructorId(), line.price()));
            total = total.add(line.price());
        }
        order.total = total.setScale(2, java.math.RoundingMode.HALF_UP);
        order.createdAt = Instant.now();
        order.updatedAt = order.createdAt;
        return order;
    }

    public void attachPayment(UUID paymentId) {
        this.paymentId = paymentId;
        this.updatedAt = Instant.now();
    }

    /** The money arrived. The earnings are saved now with the percent of today. */
    public void markPaid(Instant paidAt, int sharePercent) {
        this.status = OrderStatus.PAID;
        this.paidAt = paidAt == null ? Instant.now() : paidAt;
        this.cancelledAt = null;
        applyShare(sharePercent);
        this.updatedAt = Instant.now();
    }

    public void cancel() {
        this.status = OrderStatus.CANCELLED;
        this.cancelledAt = Instant.now();
        this.updatedAt = this.cancelledAt;
    }

    private void applyShare(int percent) {
        this.instructorSharePercent = percent;
        items.forEach(item -> item.applyShare(percent));
    }

    public boolean isPaid() {
        return status == OrderStatus.PAID;
    }

    public boolean isCancelled() {
        return status == OrderStatus.CANCELLED;
    }

    public boolean isPending() {
        return status == OrderStatus.PENDING_PAYMENT;
    }

    public UUID getId() {
        return id;
    }

    public String getOrderNumber() {
        return orderNumber;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getBuyerEmail() {
        return buyerEmail;
    }

    public String getBuyerName() {
        return buyerName;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public UUID getPaymentId() {
        return paymentId;
    }

    public Integer getInstructorSharePercent() {
        return instructorSharePercent;
    }

    public Instant getPaidAt() {
        return paidAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public List<OrderItem> getItems() {
        return items;
    }
}
