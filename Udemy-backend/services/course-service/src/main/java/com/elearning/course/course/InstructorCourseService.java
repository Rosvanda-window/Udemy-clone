package com.elearning.course.course;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.common.web.PageResponse;
import com.elearning.course.category.Category;
import com.elearning.course.category.CategoryService;
import com.elearning.course.course.dto.CourseDetailResponse;
import com.elearning.course.course.dto.CourseRequest;
import com.elearning.course.course.dto.CourseSummaryResponse;
import com.elearning.course.course.dto.ThumbnailUploadResponse;
import com.elearning.course.media.ThumbnailStorage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What an instructor does with their own courses. */
@Service
@Transactional
public class InstructorCourseService {

    private static final int MAX_PAGE_SIZE = 100;

    private final CourseRepository courseRepository;
    private final LectureRepository lectureRepository;
    private final CategoryService categoryService;
    private final OwnedCourses ownedCourses;
    private final CourseMapper mapper;
    private final ThumbnailStorage thumbnailStorage;

    InstructorCourseService(CourseRepository courseRepository,
                            LectureRepository lectureRepository,
                            CategoryService categoryService,
                            OwnedCourses ownedCourses,
                            CourseMapper mapper,
                            ThumbnailStorage thumbnailStorage) {
        this.courseRepository = courseRepository;
        this.lectureRepository = lectureRepository;
        this.categoryService = categoryService;
        this.ownedCourses = ownedCourses;
        this.mapper = mapper;
        this.thumbnailStorage = thumbnailStorage;
    }

    public CourseDetailResponse create(Jwt jwt, CourseRequest request) {
        UUID instructorId = UUID.fromString(jwt.getSubject());
        String slug = SlugGenerator.unique(request.title(), "course", courseRepository::existsBySlug);
        Course course = Course.create(slug, instructorId, instructorNameFrom(jwt), request.title().trim());
        applyDetails(course, request);
        courseRepository.save(course);
        return mapper.detail(course, true, null);
    }

    @Transactional(readOnly = true)
    public PageResponse<CourseSummaryResponse> listMine(Jwt jwt, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by("updatedAt").descending());
        Page<Course> result = courseRepository.findByInstructorId(UUID.fromString(jwt.getSubject()), pageable);
        List<CourseSummaryResponse> items = mapper.summaries(result.getContent());
        return new PageResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public CourseDetailResponse get(Jwt jwt, UUID courseId) {
        return mapper.detail(ownedCourses.requireOwned(courseId, jwt), true, null);
    }

    public CourseDetailResponse update(Jwt jwt, UUID courseId, CourseRequest request) {
        Course course = ownedCourses.requireEditable(courseId, jwt);
        applyDetails(course, request);
        return mapper.detail(course, true, null);
    }

    public ThumbnailUploadResponse createThumbnailUpload(Jwt jwt, UUID courseId, String contentType) {
        Course course = ownedCourses.requireEditable(courseId, jwt);
        ThumbnailStorage.UploadTarget target = thumbnailStorage.presignUpload(course.getId(), contentType);
        return new ThumbnailUploadResponse(target.uploadUrl(), target.key(), target.contentType(), target.expiresInSeconds());
    }

    /** DRAFT or REJECTED, then IN_REVIEW. Tells the instructor exactly what is missing. */
    public CourseDetailResponse submit(Jwt jwt, UUID courseId) {
        Course course = ownedCourses.requireOwned(courseId, jwt);
        if (course.getStatus() != CourseStatus.DRAFT && course.getStatus() != CourseStatus.REJECTED) {
            throw ApiException.conflict("COURSE_STATE_INVALID", "Only a draft or a rejected course can be submitted.");
        }
        List<String> missing = missingForSubmission(course);
        if (!missing.isEmpty()) {
            throw ApiException.badRequest("COURSE_NOT_READY",
                    "Before you submit, add: " + String.join(", ", missing) + ".");
        }
        course.submitForReview();
        return mapper.detail(course, true, null);
    }

    /** The instructor takes a published course out of the catalog. */
    public CourseDetailResponse unpublish(Jwt jwt, UUID courseId) {
        Course course = ownedCourses.requireOwned(courseId, jwt);
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw ApiException.conflict("COURSE_STATE_INVALID", "Only a published course can be unpublished.");
        }
        course.unpublish();
        return mapper.detail(course, true, null);
    }

    /** Back into the catalog without a new review. */
    public CourseDetailResponse republish(Jwt jwt, UUID courseId) {
        Course course = ownedCourses.requireOwned(courseId, jwt);
        if (course.getStatus() != CourseStatus.UNPUBLISHED) {
            throw ApiException.conflict("COURSE_STATE_INVALID", "Only an unpublished course can be published again.");
        }
        course.republish();
        return mapper.detail(course, true, null);
    }

    List<String> missingForSubmission(Course course) {
        List<String> missing = new ArrayList<>();
        if (course.getTitle() == null || course.getTitle().isBlank()) {
            missing.add("a title");
        }
        if (course.getDescription() == null || course.getDescription().isBlank()) {
            missing.add("a description");
        }
        if (course.getCategory() == null) {
            missing.add("a category");
        }
        if (course.getThumbnailKey() == null || course.getThumbnailKey().isBlank()) {
            missing.add("a thumbnail");
        }
        if (!lectureRepository.existsByCourseIdAndStatus(course.getId(), LectureStatus.READY)) {
            missing.add("at least one lecture that is ready");
        }
        return missing;
    }

    private void applyDetails(Course course, CourseRequest request) {
        Category category = (request.categorySlug() == null || request.categorySlug().isBlank())
                ? null
                : categoryService.requireBySlug(request.categorySlug());
        course.updateDetails(
                request.title().trim(),
                blankToNull(request.subtitle()),
                blankToNull(request.description()),
                category,
                request.level() == null ? CourseLevel.ALL_LEVELS : request.level(),
                (request.language() == null || request.language().isBlank()) ? "English" : request.language().trim(),
                request.price() == null ? BigDecimal.ZERO : request.price(),
                cleanList(request.whatYouWillLearn()),
                cleanList(request.requirements()));

        String thumbnailKey = request.thumbnailKey();
        if (thumbnailKey != null) {
            if (!thumbnailKey.isBlank() && !thumbnailStorage.ownsKey(course.getId(), thumbnailKey)) {
                throw ApiException.badRequest("THUMBNAIL_KEY_INVALID", "That image does not belong to this course.");
            }
            course.changeThumbnail(thumbnailKey.isBlank() ? null : thumbnailKey);
        }
    }

    private static List<String> cleanList(List<String> values) {
        return values == null ? List.of() : values.stream().map(String::trim).filter(v -> !v.isEmpty()).toList();
    }

    private static String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private static String instructorNameFrom(Jwt jwt) {
        String name = jwt.getClaimAsString("name");
        if (name == null || name.isBlank()) {
            name = jwt.getClaimAsString("preferred_username");
        }
        if (name == null || name.isBlank()) {
            name = jwt.getClaimAsString("email");
        }
        return (name == null || name.isBlank()) ? "Instructor" : name;
    }
}
