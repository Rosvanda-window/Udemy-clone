package com.elearning.user.instructor.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectRequest(
        @NotBlank(message = "Write a reason. The applicant will read it.") @Size(max = 2000, message = "Reason is too long.") String reason
) {
}
