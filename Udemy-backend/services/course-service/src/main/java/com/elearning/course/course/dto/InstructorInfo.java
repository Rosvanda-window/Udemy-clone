package com.elearning.course.course.dto;

/** The instructor box on the course page. The profile part comes from user-service (empty if it is down). */
public record InstructorInfo(
        String name,
        String headline,
        String bio,
        String avatarUrl,
        long courseCount,
        long studentCount
) {
}
