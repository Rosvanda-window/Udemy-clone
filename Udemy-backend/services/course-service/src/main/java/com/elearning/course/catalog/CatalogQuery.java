package com.elearning.course.catalog;

import java.math.BigDecimal;

import com.elearning.course.course.CourseLevel;

/** The search box and filters of the public catalog. Every field is optional. */
public record CatalogQuery(
        String keyword,
        String categorySlug,
        CourseLevel level,
        String language,
        PriceType priceType,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        BigDecimal minRating,
        Sort sort,
        int page,
        int size
) {

    public enum PriceType {
        FREE,
        PAID
    }

    public enum Sort {
        RELEVANCE,
        NEWEST,
        RATING,
        PRICE_ASC,
        PRICE_DESC
    }
}
