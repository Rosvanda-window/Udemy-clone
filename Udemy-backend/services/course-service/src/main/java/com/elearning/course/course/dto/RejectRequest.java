package com.elearning.course.course.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectRequest(
        @NotBlank(message = "Write a reason. The instructor will read it.") @Size(max = 2000, message = "Reason is too long.") String reason
) {
}
