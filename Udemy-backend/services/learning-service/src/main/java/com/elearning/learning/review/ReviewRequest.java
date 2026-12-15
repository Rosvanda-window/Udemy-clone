package com.elearning.learning.review;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/** text may be empty: a star rating alone is a review. */
public record ReviewRequest(
        @Min(value = 1, message = "Choose 1 to 5 stars.") @Max(value = 5, message = "Choose 1 to 5 stars.") int rating,
        @Size(max = 2000, message = "The review is too long.") String text
) {
}
