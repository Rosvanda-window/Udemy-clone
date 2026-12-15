package com.elearning.payment.payment;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One KHQR payment for one order. PENDING, then PAID or EXPIRED (never back). */
@Entity
@Table(name = "payments")
public class Payment {

    @Id
    private UUID id;

    @Column(name = "order_id", nullable = false, updatable = false)
    private UUID orderId;

    @Column(name = "order_number", nullable = false, updatable = false)
    private String orderNumber;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, updatable = false)
    private BigDecimal amount;

    @Column(nullable = false, updatable = false)
    private String qr;

    @Column(nullable = false, updatable = false)
    private String md5;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiresAt;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "bakong_hash")
    private String bakongHash;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** JPA needs an empty constructor. */
    protected Payment() {
    }

    public static Payment create(UUID orderId, String orderNumber, UUID userId, BigDecimal amount,
                                 String qr, String md5, Instant expiresAt) {
        Payment payment = new Payment();
        payment.id = UUID.randomUUID();
        payment.orderId = orderId;
        payment.orderNumber = orderNumber;
        payment.userId = userId;
        payment.amount = amount;
        payment.qr = qr;
        payment.md5 = md5;
        payment.status = PaymentStatus.PENDING;
        payment.expiresAt = expiresAt;
        payment.createdAt = Instant.now();
        payment.updatedAt = payment.createdAt;
        return payment;
    }

    public void markPaid(Instant paidAt, String bakongHash) {
        requirePending();
        this.status = PaymentStatus.PAID;
        this.paidAt = paidAt;
        this.bakongHash = bakongHash;
        this.updatedAt = Instant.now();
    }

    public void markExpired() {
        requirePending();
        this.status = PaymentStatus.EXPIRED;
        this.updatedAt = Instant.now();
    }

    private void requirePending() {
        if (status != PaymentStatus.PENDING) {
            throw new IllegalStateException("Payment " + id + " is already " + status);
        }
    }

    public boolean isPending() {
        return status == PaymentStatus.PENDING;
    }

    public boolean isExpiredAt(Instant now) {
        return !now.isBefore(expiresAt);
    }

    public UUID getId() {
        return id;
    }

    public UUID getOrderId() {
        return orderId;
    }

    public String getOrderNumber() {
        return orderNumber;
    }

    public UUID getUserId() {
        return userId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getQr() {
        return qr;
    }

    public String getMd5() {
        return md5;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getPaidAt() {
        return paidAt;
    }

    public String getBakongHash() {
        return bakongHash;
    }
}
