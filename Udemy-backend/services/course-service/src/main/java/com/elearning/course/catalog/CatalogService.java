package com.elearning.course.catalog;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import com.elearning.common.error.ApiException;
import com.elearning.common.web.PageResponse;
import com.elearning.course.client.UserServiceClient;
import com.elearning.course.course.Course;
import com.elearning.course.course.CourseMapper;
import com.elearning.course.course.CourseRepository;
import com.elearning.course.course.CourseStatus;
import com.elearning.course.course.dto.CourseDetailResponse;
import com.elearning.course.course.dto.CourseSummaryResponse;
import com.elearning.course.course.dto.InstructorInfo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The public catalog. Only PUBLISHED courses are ever visible here. */
@Service
@Transactional(readOnly = true)
public class CatalogService {

    private static final int MAX_PAGE_SIZE = 50;

    private final CourseRepository courseRepository;
    private final CourseMapper mapper;
    private final UserServiceClient userServiceClient;

    CatalogService(CourseRepository courseRepository, CourseMapper mapper, UserServiceClient userServiceClient) {
        this.courseRepository = courseRepository;
        this.mapper = mapper;
        this.userServiceClient = userServiceClient;
    }

    public PageResponse<CourseSummaryResponse> search(CatalogQuery query) {
        Pageable pageable = PageRequest.of(Math.max(query.page(), 0),
                Math.min(Math.max(query.size(), 1), MAX_PAGE_SIZE), sortFor(query.sort()));
        Page<Course> result = courseRepository.findAll(specification(query), pageable);
        List<CourseSummaryResponse> items = mapper.summaries(result.getContent());
        return new PageResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    public CourseDetailResponse detail(String slug) {
        Course course = courseRepository.findBySlug(slug)
                .filter(found -> found.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
        return mapper.detail(course, false, instructorInfo(course));
    }

    private InstructorInfo instructorInfo(Course course) {
        long courseCount = courseRepository.countByInstructorIdAndStatus(course.getInstructorId(), CourseStatus.PUBLISHED);
        long studentCount = courseRepository.sumStudentCount(course.getInstructorId(), CourseStatus.PUBLISHED);
        return userServiceClient.publicProfile(course.getInstructorId())
                .map(profile -> new InstructorInfo(
                        profile.name() == null ? course.getInstructorName() : profile.name(),
                        profile.headline(), profile.bio(), profile.avatarUrl(), courseCount, studentCount))
                // user-service is down: show the name saved on the course.
                .orElseGet(() -> new InstructorInfo(course.getInstructorName(), null, null, null, courseCount, studentCount));
    }

    static Specification<Course> specification(CatalogQuery query) {
        List<Specification<Course>> parts = new ArrayList<>();
        parts.add((root, q, cb) -> cb.equal(root.get("status"), CourseStatus.PUBLISHED));

        if (hasText(query.keyword())) {
            String pattern = "%" + escapeLike(query.keyword().trim().toLowerCase()) + "%";
            parts.add((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), pattern, '\\'),
                    cb.like(cb.lower(root.get("subtitle")), pattern, '\\'),
                    cb.like(cb.lower(root.get("instructorName")), pattern, '\\')));
        }
        if (hasText(query.categorySlug())) {
            parts.add((root, q, cb) -> cb.equal(root.get("category").get("slug"), query.categorySlug()));
        }
        if (query.level() != null) {
            parts.add((root, q, cb) -> cb.equal(root.get("level"), query.level()));
        }
        if (hasText(query.language())) {
            parts.add((root, q, cb) -> cb.equal(cb.lower(root.get("language")), query.language().trim().toLowerCase()));
        }
        if (query.priceType() == CatalogQuery.PriceType.FREE) {
            parts.add((root, q, cb) -> cb.equal(root.<BigDecimal>get("price"), BigDecimal.ZERO));
        } else if (query.priceType() == CatalogQuery.PriceType.PAID) {
            parts.add((root, q, cb) -> cb.greaterThan(root.<BigDecimal>get("price"), BigDecimal.ZERO));
        }
        if (query.minPrice() != null) {
            parts.add((root, q, cb) -> cb.greaterThanOrEqualTo(root.<BigDecimal>get("price"), query.minPrice()));
        }
        if (query.maxPrice() != null) {
            parts.add((root, q, cb) -> cb.lessThanOrEqualTo(root.<BigDecimal>get("price"), query.maxPrice()));
        }
        if (query.minRating() != null) {
            parts.add((root, q, cb) -> cb.greaterThanOrEqualTo(root.<BigDecimal>get("ratingAverage"), query.minRating()));
        }
        return Specification.allOf(parts);
    }

    static Sort sortFor(CatalogQuery.Sort sort) {
        CatalogQuery.Sort chosen = sort == null ? CatalogQuery.Sort.RELEVANCE : sort;
        Sort ordered = switch (chosen) {
            case NEWEST -> Sort.by(Sort.Order.desc("publishedAt"));
            case RATING -> Sort.by(Sort.Order.desc("ratingAverage"), Sort.Order.desc("ratingCount"));
            case PRICE_ASC -> Sort.by(Sort.Order.asc("price"));
            case PRICE_DESC -> Sort.by(Sort.Order.desc("price"));
            case RELEVANCE -> Sort.by(Sort.Order.desc("studentCount"), Sort.Order.desc("ratingAverage"));
        };
        // A last rule keeps the order stable between pages.
        return ordered.and(Sort.by(Sort.Order.asc("id")));
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    /** % and _ typed by the visitor are normal letters, not wildcards. */
    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
