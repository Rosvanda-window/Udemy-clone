package com.elearning.order.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;

class EarningCalculatorTest {

    @Test
    void instructorGetsThirtySevenPercent() {
        assertThat(EarningCalculator.earning(new BigDecimal("10.00"), 37)).isEqualByComparingTo("3.70");
        assertThat(EarningCalculator.earning(new BigDecimal("100.00"), 37)).isEqualByComparingTo("37.00");
    }

    @Test
    void roundsHalfUpToTwoDecimals() {
        // 19.99 * 37% = 7.3963
        assertThat(EarningCalculator.earning(new BigDecimal("19.99"), 37)).isEqualByComparingTo("7.40");
        // 0.15 * 37% = 0.0555  -> 0.06
        assertThat(EarningCalculator.earning(new BigDecimal("0.15"), 37)).isEqualByComparingTo("0.06");
        // 0.01 * 37% = 0.0037  -> 0.00
        assertThat(EarningCalculator.earning(new BigDecimal("0.01"), 37)).isEqualByComparingTo("0.00");
        // exactly half: 0.50 * 1% = 0.005 -> 0.01
        assertThat(EarningCalculator.earning(new BigDecimal("0.50"), 1)).isEqualByComparingTo("0.01");
    }

    @Test
    void freeOrderEarnsNothing() {
        assertThat(EarningCalculator.earning(BigDecimal.ZERO, 37)).isEqualByComparingTo("0.00");
        assertThat(EarningCalculator.earning(new BigDecimal("0.00"), 37).scale()).isEqualTo(2);
    }

    @Test
    void orderNumberHasTheAgreedShape() {
        String number = OrderNumbers.format(LocalDate.of(2026, 12, 15), 42);
        assertThat(number).isEqualTo("ORD-20261215-000042");
        assertThat(number).hasSizeLessThanOrEqualTo(25);
        assertThat(OrderNumbers.format(LocalDate.of(2026, 1, 2), 1234567)).isEqualTo("ORD-20260102-1234567");
    }
}
