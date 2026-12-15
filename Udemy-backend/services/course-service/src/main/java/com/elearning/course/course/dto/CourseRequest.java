package com.elearning.course.course.dto;

import java.math.BigDecimal;
import java.util.List;

import com.elearning.course.course.CourseLevel;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Body to create or replace a course (everything except the title may be empty while it is a draft).
 * price: 0 or empty means a free course. thumbnailKey: omit = keep, "" = remove,
 * or a key from the thumbnail-upload endpoint.
 */
public record CourseRequest(
        @NotBlank(message = "Enter a course title.") @Size(max = 255, message = "Title is too long.") String title,
        @Size(max = 255, message = "Subtitle is too long.") String subtitle,
        @Size(max = 10000, message = "Description is too long.") String description,
        String categorySlug,
        CourseLevel level,
        @Size(max = 50, message = "Language is too long.") String language,
        @DecimalMin(value = "0.00", message = "Price cannot be negative.")
        @Digits(integer = 10, fraction = 2, message = "Use at most 2 decimals.") BigDecimal price,
        @Size(max = 20, message = "Add at most 20 learning points.") List<@NotBlank @Size(max = 500) String> whatYouWillLearn,
        @Size(max = 20, message = "Add at most 20 requirements.") List<@NotBlank @Size(max = 500) String> requirements,
        @Size(max = 500) String thumbnailKey
) {
}
