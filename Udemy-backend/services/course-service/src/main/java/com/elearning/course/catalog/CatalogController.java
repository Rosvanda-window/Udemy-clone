package com.elearning.course.catalog;

import java.math.BigDecimal;

import com.elearning.common.error.ApiException;
import com.elearning.common.web.PageResponse;
import com.elearning.course.course.CourseLevel;
import com.elearning.course.course.dto.CourseDetailResponse;
import com.elearning.course.course.dto.CourseSummaryResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Public: no login needed (the path is listed in elearning.security.public-paths). */
@RestController
@RequestMapping("/api/v1/catalog/courses")
public class CatalogController {

    private final CatalogService catalogService;

    CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    public PageResponse<CourseSummaryResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String priceType,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) BigDecimal minRating,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return catalogService.search(new CatalogQuery(keyword, category,
                parse(CourseLevel.class, level), language, parse(CatalogQuery.PriceType.class, priceType),
                minPrice, maxPrice, minRating, parse(CatalogQuery.Sort.class, sort), page, size));
    }

    /** "price-asc", "Price_Asc" and "PRICE_ASC" all work. An unknown value is a clear 400, not a 500. */
    private static <E extends Enum<E>> E parse(Class<E> type, String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(type, value.trim().toUpperCase().replace('-', '_'));
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("INVALID_FILTER", "\"" + value + "\" is not a valid value for " + type.getSimpleName() + ".");
        }
    }

    @GetMapping("/{slug}")
    public CourseDetailResponse detail(@PathVariable String slug) {
        return catalogService.detail(slug);
    }
}
