package com.elearning.payment.payment;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.payment.bakong.BakongClient;
import com.elearning.payment.bakong.BakongUnavailableException;
import com.elearning.payment.bakong.KhqrGenerator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {

    private final PaymentRepository repository;
    private final KhqrGenerator khqrGenerator;
    private final BakongClient bakong;
    private final PaymentProcessor processor;
    private final Duration expiry;
    private final String merchantName;

    PaymentService(PaymentRepository repository,
                   KhqrGenerator khqrGenerator,
                   BakongClient bakong,
                   PaymentProcessor processor,
                   @Value("${payment.expiry-minutes:10}") long expiryMinutes,
                   @Value("${bakong.merchant-name}") String merchantName) {
        this.repository = repository;
        this.khqrGenerator = khqrGenerator;
        this.bakong = bakong;
        this.processor = processor;
        this.expiry = Duration.ofMinutes(expiryMinutes);
        this.merchantName = merchantName;
    }

    /**
     * One payment per order. Asking again for the same order gives back the same payment.
     * Not one big transaction on purpose: if the insert loses a race, Postgres aborts that transaction,
     * and we must still be able to read the winner's payment afterwards.
     */
    public PaymentResponse create(CreatePaymentRequest request) {
        return repository.findByOrderId(request.orderId())
                .map(this::toResponse)
                .orElseGet(() -> createNew(request));
    }

    private PaymentResponse createNew(CreatePaymentRequest request) {
        BigDecimal amount = request.amount().setScale(2, java.math.RoundingMode.HALF_UP);
        String qr = khqrGenerator.generate(request.orderNumber(), amount);
        Payment payment = Payment.create(request.orderId(), request.orderNumber(), request.userId(), amount,
                qr, md5(qr), Instant.now().plus(expiry));
        try {
            return toResponse(repository.saveAndFlush(payment));
        } catch (DataIntegrityViolationException e) {
            // Two requests for the same order at the same time: the other one won. Give back its payment.
            return repository.findByOrderId(request.orderId()).map(this::toResponse).orElseThrow(() -> e);
        }
    }

    /** Only the buyer can read a payment. For anyone else it looks like it does not exist. */
    @Transactional(readOnly = true)
    public PaymentResponse get(UUID userId, UUID paymentId) {
        return repository.findById(paymentId)
                .filter(payment -> payment.getUserId().equals(userId))
                .map(this::toResponse)
                .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "We could not find this payment."));
    }

    /**
     * The buyer cancels an unpaid payment. Bakong is asked first, so a payment that was paid is never cancelled
     * (it becomes PAID). If Bakong does not answer, nothing is decided and the buyer can try again.
     * A payment that is not PENDING any more is returned as it is.
     */
    public PaymentResponse cancel(UUID userId, UUID paymentId) {
        Payment payment = repository.findById(paymentId)
                .filter(found -> found.getUserId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "We could not find this payment."));
        if (!payment.isPending()) {
            return toResponse(payment);
        }
        BakongClient.PaidTransaction paid;
        try {
            paid = bakong.findPaid(List.of(payment.getMd5())).get(payment.getMd5());
        } catch (BakongUnavailableException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "BANK_UNAVAILABLE",
                    "We could not check with the bank. Try again in a moment.");
        }
        processor.cancel(paymentId, paid, Instant.now());
        return toResponse(repository.findById(paymentId).orElseThrow());
    }

    @Transactional(readOnly = true)
    public PaymentResponse getInternal(UUID paymentId) {
        return repository.findById(paymentId)
                .map(this::toResponse)
                .orElseThrow(() -> ApiException.notFound("PAYMENT_NOT_FOUND", "We could not find this payment."));
    }

    PaymentResponse toResponse(Payment payment) {
        return new PaymentResponse(payment.getId(), payment.getOrderId(), payment.getOrderNumber(), payment.getStatus(),
                payment.getAmount(), payment.getQr(), merchantName, payment.getExpiresAt(), payment.getPaidAt());
    }

    static String md5(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("MD5").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
