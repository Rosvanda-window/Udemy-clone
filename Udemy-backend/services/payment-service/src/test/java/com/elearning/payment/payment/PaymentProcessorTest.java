package com.elearning.payment.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.elearning.payment.AbstractIntegrationTest;
import com.elearning.payment.bakong.BakongClient;
import com.elearning.payment.bakong.BakongUnavailableException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** The rules of docs/phase1-scope.md for payments, one test each. */
class PaymentProcessorTest extends AbstractIntegrationTest {

    @Autowired
    PaymentProcessor processor;

    @Autowired
    PaymentRepository repository;

    private Payment pending(String amount, Instant expiresAt) {
        UUID id = UUID.randomUUID();
        Payment payment = Payment.create(UUID.randomUUID(), "ORD-" + id.toString().substring(0, 8), UUID.randomUUID(),
                new BigDecimal(amount), "qr-" + id, id.toString().replace("-", ""), expiresAt);
        return repository.saveAndFlush(payment);
    }

    private BakongClient.PaidTransaction paid(Payment payment, String amount, String currency) {
        return new BakongClient.PaidTransaction(payment.getMd5(), "hash-" + payment.getId(), new BigDecimal(amount), currency, Instant.now());
    }

    private PaymentStatus status(Payment payment) {
        return repository.findById(payment.getId()).orElseThrow().getStatus();
    }

    @Test
    void paidWithRightAmountBecomesPaidOnceAndPublishesEvent() {
        Payment payment = pending("10.00", Instant.now().plusSeconds(600));
        assertThat(processor.apply(payment.getId(), paid(payment, "10.00", "USD"), Instant.now())).isEqualTo(PaymentProcessor.Outcome.PAID);
        assertThat(status(payment)).isEqualTo(PaymentStatus.PAID);
        assertThat(outboxCount("payment.completed", payment.getId())).isEqualTo(1);

        // The same answer again changes nothing and publishes nothing.
        assertThat(processor.apply(payment.getId(), paid(payment, "10.00", "USD"), Instant.now())).isEqualTo(PaymentProcessor.Outcome.UNCHANGED);
        assertThat(outboxCount("payment.completed", payment.getId())).isEqualTo(1);
    }

    @Test
    void wrongAmountStaysPendingUntilItExpires() {
        Payment payment = pending("10.00", Instant.now().plusSeconds(600));
        assertThat(processor.apply(payment.getId(), paid(payment, "9.99", "USD"), Instant.now())).isEqualTo(PaymentProcessor.Outcome.UNCHANGED);
        assertThat(status(payment)).isEqualTo(PaymentStatus.PENDING);

        assertThat(processor.apply(payment.getId(), paid(payment, "10.00", "KHR"), Instant.now())).isEqualTo(PaymentProcessor.Outcome.UNCHANGED);
        assertThat(status(payment)).isEqualTo(PaymentStatus.PENDING);

        // After the expiry time a wrong payment ends as EXPIRED.
        assertThat(processor.apply(payment.getId(), paid(payment, "9.99", "USD"), Instant.now().plusSeconds(601))).isEqualTo(PaymentProcessor.Outcome.EXPIRED);
        assertThat(status(payment)).isEqualTo(PaymentStatus.EXPIRED);
        assertThat(outboxCount("payment.completed", payment.getId())).isZero();
    }

    @Test
    void paidWinsOverExpiredInTheSameCheck() {
        Payment payment = pending("10.00", Instant.now().minusSeconds(5));
        assertThat(processor.apply(payment.getId(), paid(payment, "10.00", "USD"), Instant.now())).isEqualTo(PaymentProcessor.Outcome.PAID);
        assertThat(status(payment)).isEqualTo(PaymentStatus.PAID);
        assertThat(outboxCount("payment.expired", payment.getId())).isZero();
    }

    @Test
    void unpaidAndLateBecomesExpiredOnce() {
        Payment payment = pending("10.00", Instant.now().minusSeconds(5));
        assertThat(processor.apply(payment.getId(), null, Instant.now())).isEqualTo(PaymentProcessor.Outcome.EXPIRED);
        assertThat(processor.apply(payment.getId(), null, Instant.now())).isEqualTo(PaymentProcessor.Outcome.UNCHANGED);
        assertThat(outboxCount("payment.expired", payment.getId())).isEqualTo(1);
    }

    @Test
    void unpaidButNotLateStaysPending() {
        Payment payment = pending("10.00", Instant.now().plusSeconds(300));
        assertThat(processor.apply(payment.getId(), null, Instant.now())).isEqualTo(PaymentProcessor.Outcome.UNCHANGED);
        assertThat(status(payment)).isEqualTo(PaymentStatus.PENDING);
    }

    @Test
    void checkRoundUsesBakongAnswers() {
        Payment paidOne = pending("3.00", Instant.now().plusSeconds(600));
        Payment lateOne = pending("4.00", Instant.now().minusSeconds(5));
        when(bakong.findPaid(anyCollection())).thenReturn(Map.of(paidOne.getMd5(), paid(paidOne, "3.00", "USD")));

        processor.checkPending();

        assertThat(status(paidOne)).isEqualTo(PaymentStatus.PAID);
        assertThat(status(lateOne)).isEqualTo(PaymentStatus.EXPIRED);
    }

    @Test
    void whenBakongDoesNotAnswerNothingIsDecided() {
        Payment lateOne = pending("4.00", Instant.now().minusSeconds(5));
        when(bakong.findPaid(anyCollection())).thenThrow(new BakongUnavailableException("down", null));

        processor.checkPending();

        // It might have been paid. We must not expire it without an answer.
        assertThat(status(lateOne)).isEqualTo(PaymentStatus.PENDING);
        assertThat(List.of(outboxCount("payment.expired", lateOne.getId()))).containsExactly(0);
    }
}
