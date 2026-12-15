package com.elearning.learning.review;

import java.util.Optional;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.common.event.ReviewCreatedEvent;
import com.elearning.common.event.ReviewUpdatedEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.common.web.PageResponse;
import com.elearning.learning.enrollment.EnrollmentRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ReviewService {

    private static final int MAX_PAGE_SIZE = 50;

    private final ReviewRepository reviewRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final OutboxWriter outboxWriter;

    ReviewService(ReviewRepository reviewRepository, EnrollmentRepository enrollmentRepository, OutboxWriter outboxWriter) {
        this.reviewRepository = reviewRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.outboxWriter = outboxWriter;
    }

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> list(UUID courseId, int page, int size) {
        return PageResponse.from(reviewRepository.findByCourseId(courseId,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), Sort.by(Sort.Direction.DESC, "createdAt"))),
                ReviewResponse::from);
    }

    @Transactional(readOnly = true)
    public Optional<ReviewResponse> mine(UUID userId, UUID courseId) {
        return reviewRepository.findByUserIdAndCourseId(userId, courseId).map(ReviewResponse::from);
    }

    /** Creates my review, or edits it. Only a learner enrolled in the course may review it. */
    public ReviewResponse save(Jwt jwt, UUID courseId, ReviewRequest request) {
        UUID userId = UUID.fromString(jwt.getSubject());
        if (!enrollmentRepository.existsByUserIdAndCourseId(userId, courseId)) {
            throw ApiException.forbidden("NOT_ENROLLED", "Enroll in this course to review it.");
        }
        String name = jwt.getClaimAsString("name");
        String author = name == null || name.isBlank() ? "Learner" : name.trim();
        String text = request.text() == null ? "" : request.text().trim();

        Optional<Review> existing = reviewRepository.findByUserIdAndCourseId(userId, courseId);
        try {
            if (existing.isPresent()) {
                Review review = existing.get();
                int previous = review.getRating();
                review.edit(author, request.rating(), text);
                reviewRepository.flush();
                // A new text with the same stars changes nothing in the course's rating summary.
                if (previous != request.rating()) {
                    outboxWriter.write(ReviewUpdatedEvent.of(courseId, request.rating(), previous));
                }
                return ReviewResponse.from(review);
            }
            Review review = reviewRepository.saveAndFlush(Review.create(courseId, userId, author, request.rating(), text));
            outboxWriter.write(ReviewCreatedEvent.of(courseId, request.rating()));
            return ReviewResponse.from(review);
        } catch (DataIntegrityViolationException e) {
            // Two requests created the first review at the same time.
            throw ApiException.conflict("REVIEW_CONFLICT", "Your review was saved by another request. Please try again.");
        }
    }
}
