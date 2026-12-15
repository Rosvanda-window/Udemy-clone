package com.elearning.payment.payment;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PaymentServiceMd5Test {

    @Test
    void md5IsLowerCaseHex() {
        assertThat(PaymentService.md5("hello")).isEqualTo("5d41402abc4b2a76b9719d911017c592");
        assertThat(PaymentService.md5("")).isEqualTo("d41d8cd98f00b204e9800998ecf8427e");
    }
}
