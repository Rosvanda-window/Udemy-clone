package com.elearning.order.order;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** The instructor's earning is a flat percent of the price saved in the order. USD, two decimals, half up. */
public final class EarningCalculator {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private EarningCalculator() {
    }

    public static BigDecimal earning(BigDecimal price, int percent) {
        return price.multiply(BigDecimal.valueOf(percent)).divide(HUNDRED, 2, RoundingMode.HALF_UP);
    }
}
