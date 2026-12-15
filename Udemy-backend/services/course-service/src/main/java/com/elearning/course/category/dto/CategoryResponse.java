package com.elearning.course.category.dto;

import java.util.UUID;

import com.elearning.course.category.Category;

public record CategoryResponse(UUID id, String slug, String name) {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(category.getId(), category.getSlug(), category.getName());
    }
}
