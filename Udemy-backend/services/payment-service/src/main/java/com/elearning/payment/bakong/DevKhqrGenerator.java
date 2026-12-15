package com.elearning.payment.bakong;

import java.math.BigDecimal;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * A FAKE QR text for local work. No banking app can pay it. Every call gives a different text,
 * so every payment has its own MD5. The real generator (NBC KHQR SDK) replaces it later.
 */
@Component
@ConditionalOnProperty(name = "bakong.khqr-generator", havingValue = "dev", matchIfMissing = true)
class DevKhqrGenerator implements KhqrGenerator {

    private final String accountId;
    private final String merchantName;

    DevKhqrGenerator(@Value("${bakong.account-id:}") String accountId,
                     @Value("${bakong.merchant-name}") String merchantName) {
        this.accountId = accountId;
        this.merchantName = merchantName;
    }

    @Override
    public String generate(String billNumber, BigDecimal amount) {
        return "DEV-KHQR|" + accountId + "|" + merchantName + "|USD|" + amount.toPlainString()
                + "|" + billNumber + "|" + UUID.randomUUID();
    }
}
