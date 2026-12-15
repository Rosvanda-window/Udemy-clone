package com.elearning.payment.bakong;

import java.math.BigDecimal;

/** Makes the KHQR text for one payment. The real one uses the NBC KHQR SDK. */
public interface KhqrGenerator {

    /**
     * @param billNumber the order number (KHQR allows at most 25 characters)
     * @param amount     USD, two decimals
     * @return the text that the frontend draws as a QR code
     */
    String generate(String billNumber, BigDecimal amount);
}
