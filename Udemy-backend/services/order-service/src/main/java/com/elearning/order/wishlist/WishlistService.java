package com.elearning.order.wishlist;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.elearning.common.error.ApiException;
import com.elearning.order.client.CourseServiceClient;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

@Service
public class WishlistService {

    private final WishlistRepository repository;
    private final CourseServiceClient courseClient;

    WishlistService(WishlistRepository repository, CourseServiceClient courseClient) {
        this.repository = repository;
        this.courseClient = courseClient;
    }

    /** Saved courses, newest first. A course that is no longer published is hidden (it stays saved). */
    public List<WishlistItemResponse> list(UUID userId) {
        List<WishlistItem> items = repository.findByUserIdOrderByCreatedAtDesc(userId);
        Map<UUID, CourseServiceClient.CourseInfo> courses = courseClient
                .courses(items.stream().map(WishlistItem::getCourseId).toList()).stream()
                .collect(Collectors.toMap(CourseServiceClient.CourseInfo::id, Function.identity()));
        return items.stream()
                .filter(item -> courses.containsKey(item.getCourseId()) && courses.get(item.getCourseId()).isPublished())
                .map(item -> {
                    CourseServiceClient.CourseInfo course = courses.get(item.getCourseId());
                    return new WishlistItemResponse(course.id(), course.slug(), course.title(), course.instructorName(),
                            course.price(), item.getCreatedAt());
                })
                .toList();
    }

    /** Adding a course twice is fine: nothing changes. */
    public void add(UUID userId, UUID courseId) {
        if (repository.existsByUserIdAndCourseId(userId, courseId)) {
            return;
        }
        CourseServiceClient.CourseInfo course = courseClient.course(courseId)
                .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
        if (!course.isPublished()) {
            throw ApiException.conflict("COURSE_NOT_AVAILABLE", "This course is not available.");
        }
        try {
            repository.saveAndFlush(WishlistItem.of(userId, courseId));
        } catch (DataIntegrityViolationException e) {
            // The same course was added at the same moment. That is fine.
        }
    }

    public void remove(UUID userId, UUID courseId) {
        repository.remove(userId, courseId);
    }
}
