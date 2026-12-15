package com.elearning.payment.payment;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Every few seconds: ask Bakong about all pending payments. */
@Component
class PaymentCheckJob {

    private static final Logger log = LoggerFactory.getLogger(PaymentCheckJob.class);

    private final PaymentProcessor processor;

    PaymentCheckJob(PaymentProcessor processor) {
        this.processor = processor;
    }

    @Scheduled(fixedDelayString = "${payment.check-interval-ms:5000}", initialDelayString = "${payment.check-interval-ms:5000}")
    void run() {
        try {
            processor.checkPending();
        } catch (RuntimeException e) {
            // The job must never stop. The next round tries again.
            log.error("Payment check round failed", e);
        }
    }
}
