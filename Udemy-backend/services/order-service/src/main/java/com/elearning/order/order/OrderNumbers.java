package com.elearning.order.order;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;

import org.springframework.stereotype.Component;

/** ORD-yyyyMMdd-NNNNNN (19 characters, so it fits the KHQR bill number limit of 25). */
@Component
class OrderNumbers {

    private static final DateTimeFormatter DAY = DateTimeFormatter.BASIC_ISO_DATE;

    private final OrderRepository repository;

    OrderNumbers(OrderRepository repository) {
        this.repository = repository;
    }

    String next() {
        return format(LocalDate.now(ZoneOffset.UTC), repository.nextOrderSequence());
    }

    static String format(LocalDate day, long sequence) {
        return "ORD-" + DAY.format(day) + "-" + String.format("%06d", sequence);
    }
}
