package com.elearning.order.cart;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.elearning.common.error.ApiException;
import com.elearning.order.client.CourseServiceClient;
import com.elearning.order.client.LearningServiceClient;
import com.elearning.order.wishlist.WishlistRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

@Service
public class CartService {

    private final CartRepository repository;
    private final CourseServiceClient courseClient;
    private final LearningServiceClient learningClient;
    private final WishlistRepository wishlistRepository;

    CartService(CartRepository repository, CourseServiceClient courseClient,
                LearningServiceClient learningClient, WishlistRepository wishlistRepository) {
        this.repository = repository;
        this.courseClient = courseClient;
        this.learningClient = learningClient;
        this.wishlistRepository = wishlistRepository;
    }

    /**
     * The cart with today's prices. A course that is not published any more is left out of the list
     * (checkout will tell the learner), so the cart never shows a price that is not real.
     */
    public CartResponse get(UUID userId) {
        List<CartItem> items = repository.findByUserIdOrderByCreatedAtAsc(userId);
        Map<UUID, CourseServiceClient.CourseInfo> courses = courseClient
                .courses(items.stream().map(CartItem::getCourseId).toList()).stream()
                .collect(Collectors.toMap(CourseServiceClient.CourseInfo::id, Function.identity()));
        List<CartResponse.Item> lines = items.stream()
                .filter(item -> courses.containsKey(item.getCourseId()) && courses.get(item.getCourseId()).isPublished())
                .map(item -> courses.get(item.getCourseId()))
                .map(course -> new CartResponse.Item(course.id(), course.slug(), course.title(), course.instructorName(), course.price()))
                .toList();
        BigDecimal total = lines.stream().map(CartResponse.Item::price).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartResponse(lines, total);
    }

    /**
     * Rules: the course must be published and paid (free courses use Enroll now), it is not my own course,
     * not already in my cart, and not already mine. Adding it also takes it off the wishlist ("move to cart").
     */
    public void add(UUID userId, UUID courseId) {
        CourseServiceClient.CourseInfo course = courseClient.course(courseId)
                .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
        if (!course.isPublished()) {
            throw ApiException.conflict("COURSE_NOT_AVAILABLE", "This course is not available.");
        }
        if (course.isFree()) {
            throw ApiException.badRequest("FREE_COURSE", "This course is free. Use Enroll now instead of the cart.");
        }
        if (userId.equals(course.instructorId())) {
            throw ApiException.conflict("OWN_COURSE", "You cannot buy your own course.");
        }
        if (repository.existsByUserIdAndCourseId(userId, courseId)) {
            throw ApiException.conflict("ALREADY_IN_CART", "This course is already in your cart.");
        }
        if (learningClient.isEnrolled(userId, courseId)) {
            throw ApiException.conflict("ALREADY_ENROLLED", "You already own this course.");
        }
        try {
            repository.saveAndFlush(CartItem.of(userId, courseId));
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("ALREADY_IN_CART", "This course is already in your cart.");
        }
        wishlistRepository.remove(userId, courseId);
    }

    public void remove(UUID userId, UUID courseId) {
        repository.remove(userId, courseId);
    }
}
