package com.elearning.common.web;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

/** List response body: {@code { items, page, size, totalItems, totalPages }} with a zero-based {@code page}. */
public record PageResponse<T>(List<T> items, int page, int size, long totalItems, int totalPages) {

    public PageResponse {
        items = List.copyOf(items);
    }

    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(page.getContent(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }

    /** Maps entities to DTOs, e.g. {@code PageResponse.from(coursePage, mapper::toSummary)}. */
    public static <E, T> PageResponse<T> from(Page<E> page, Function<? super E, ? extends T> mapper) {
        List<T> items = page.getContent().stream().<T>map(mapper).toList();
        return new PageResponse<>(items, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }
}
