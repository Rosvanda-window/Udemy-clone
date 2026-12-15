package com.elearning.course.course.dto;

import java.util.UUID;

import com.elearning.course.course.LectureStatus;
import com.elearning.course.course.LectureType;

/** article is null for a locked lecture (paid course page) and for video lectures. */
public record LectureResponse(
        UUID id,
        String title,
        LectureType type,
        int durationSeconds,
        boolean freePreview,
        LectureStatus status,
        String article,
        String videoName
) {
}
