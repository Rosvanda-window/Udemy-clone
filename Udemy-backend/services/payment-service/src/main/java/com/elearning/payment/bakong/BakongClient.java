package com.elearning.payment.bakong;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.Map;

/** Asks Bakong which payments are paid. Behind an interface so tests do not need the real API. */
public interface BakongClient {

    /** What Bakong knows about a paid payment. {@code currency} may be null if Bakong did not say. */
    record PaidTransaction(String md5, String hash, BigDecimal amount, String currency, Instant paidAt) {
    }

    /**
     * Checks up to 50 MD5 values. Returns only the ones that are PAID, by MD5. A payment that is not in the
     * result is not paid (yet).
     *
     * @throws BakongUnavailableException if Bakong could not answer. The caller must then decide nothing
     *                                    (an expiry decision without an answer could expire a paid payment).
     */
    Map<String, PaidTransaction> findPaid(Collection<String> md5Values);
}
