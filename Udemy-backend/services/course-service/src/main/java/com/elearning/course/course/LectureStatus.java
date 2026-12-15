package com.elearning.course.course;

/** UPLOADING, then PROCESSING, then READY or ERROR (driven by the Mux webhooks). An article is READY when saved. */
public enum LectureStatus {
    UPLOADING,
    PROCESSING,
    READY,
    ERROR
}
