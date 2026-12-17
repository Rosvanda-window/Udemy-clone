package com.elearning.payment.payment;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.elearning.common.event.PaymentCompletedEvent;
import com.elearning.common.event.PaymentExpiredEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.payment.bakong.BakongClient;
import com.elearning.payment.bakong.BakongUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Looks at all PENDING payments: paid ones become PAID, late ones become EXPIRED.
 * Rules (docs/phase1-scope.md): ask Bakong first, so PAID wins over EXPIRED; a wrong amount stays PENDING
 * until it expires; every payment is changed at most once (the row is locked and its status is checked again).
 */
@Component
public class PaymentProcessor {

    public enum Outcome {
        PAID,
        EXPIRED,
        UNCHANGED
    }

    private static final Logger log = LoggerFactory.getLogger(PaymentProcessor.class);
    private static final int MAX_PER_RUN = 500;

    private final PaymentRepository repository;
    private final BakongClient bakong;
    private final OutboxWriter outboxWriter;
    private final TransactionTemplate transactions;
    private final int batchSize;

    PaymentProcessor(PaymentRepository repository,
                     BakongClient bakong,
                     OutboxWriter outboxWriter,
                     PlatformTransactionManager transactionManager,
                     @Value("${payment.check-batch-size:50}") int batchSize) {
        this.repository = repository;
        this.bakong = bakong;
        this.outboxWriter = outboxWriter;
        this.transactions = new TransactionTemplate(transactionManager);
        this.batchSize = Math.min(Math.max(batchSize, 1), 50);
    }

    /** One round of the check job. */
    public void checkPending() {
        List<Payment> pending = repository.findByStatusOrderByCreatedAtAsc(PaymentStatus.PENDING, PageRequest.of(0, MAX_PER_RUN));
        for (int from = 0; from < pending.size(); from += batchSize) {
            List<Payment> batch = pending.subList(from, Math.min(from + batchSize, pending.size()));
            Map<String, BakongClient.PaidTransaction> paid;
            try {
                paid = bakong.findPaid(batch.stream().map(Payment::getMd5).toList());
            } catch (BakongUnavailableException e) {
                // No answer from Bakong: decide nothing, not even an expiry. We try again at the next round.
                log.warn("Skipping {} payments, Bakong did not answer: {}", batch.size(), e.getMessage());
                continue;
            }
            for (Payment payment : batch) {
                try {
                    apply(payment.getId(), paid.get(payment.getMd5()), Instant.now());
                } catch (RuntimeException e) {
                    log.error("Could not process payment {}", payment.getId(), e);
                }
            }
        }
    }

    /**
     * Applies what Bakong said ({@code paid} is null if not paid) to one payment, in its own transaction.
     * Safe to call again and again: a payment that is no longer PENDING is left alone.
     */
    public Outcome apply(UUID paymentId, BakongClient.PaidTransaction paid, Instant now) {
        return apply(paymentId, paid, now, false);
    }

    /**
     * The buyer gave up. Same rules as {@link #apply}, but an unpaid payment expires now, not at its expiry time.
     * {@code paid} is what Bakong said a moment ago (null if not paid): a payment that was paid still becomes PAID.
     */
    public Outcome cancel(UUID paymentId, BakongClient.PaidTransaction paid, Instant now) {
        return apply(paymentId, paid, now, true);
    }

    private Outcome apply(UUID paymentId, BakongClient.PaidTransaction paid, Instant now, boolean cancelNow) {
        return transactions.execute(status -> {
            Payment payment = repository.findByIdForUpdate(paymentId).orElse(null);
            if (payment == null || !payment.isPending()) {
                return Outcome.UNCHANGED;
            }
            if (paid != null) {
                if (amountMatches(payment, paid)) {
                    payment.markPaid(paid.paidAt() == null ? now : paid.paidAt(), paid.hash());
                    outboxWriter.write(PaymentCompletedEvent.of(payment.getId(), payment.getOrderId(), payment.getAmount(),
                            payment.getPaidAt(), payment.getBakongHash()));
                    return Outcome.PAID;
                }
                log.warn("Payment {} was paid with a wrong amount: expected {} USD, Bakong says {} {}. It stays PENDING.",
                        payment.getId(), payment.getAmount(), paid.amount(), paid.currency());
            }
            if (cancelNow || payment.isExpiredAt(now)) {
                payment.markExpired();
                outboxWriter.write(PaymentExpiredEvent.of(payment.getId(), payment.getOrderId()));
                return Outcome.EXPIRED;
            }
            return Outcome.UNCHANGED;
        });
    }

    static boolean amountMatches(Payment payment, BakongClient.PaidTransaction paid) {
        boolean currencyOk = paid.currency() == null || "USD".equalsIgnoreCase(paid.currency());
        return currencyOk && paid.amount() != null && paid.amount().compareTo(payment.getAmount()) == 0;
    }
}
