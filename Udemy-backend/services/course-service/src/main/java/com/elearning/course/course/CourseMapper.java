package com.elearning.course.course;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import com.elearning.course.course.CourseStats.Stats;
import com.elearning.course.course.dto.CourseDetailResponse;
import com.elearning.course.course.dto.CourseSummaryResponse;
import com.elearning.course.course.dto.InstructorInfo;
import com.elearning.course.course.dto.LectureResponse;
import com.elearning.course.course.dto.SectionResponse;
import com.elearning.course.media.ThumbnailStorage;
import org.springframework.stereotype.Component;

/** Turns entities into API responses. Plain code: the fields are few and the rules are visible here. */
@Component
public class CourseMapper {

    private final ThumbnailStorage thumbnailStorage;
    private final CourseStats courseStats;
    private final SectionRepository sectionRepository;
    private final LectureRepository lectureRepository;

    CourseMapper(ThumbnailStorage thumbnailStorage, CourseStats courseStats,
                 SectionRepository sectionRepository, LectureRepository lectureRepository) {
        this.thumbnailStorage = thumbnailStorage;
        this.courseStats = courseStats;
        this.sectionRepository = sectionRepository;
        this.lectureRepository = lectureRepository;
    }

    /** A list of courses. The stats of all of them are loaded with one query. */
    public List<CourseSummaryResponse> summaries(List<Course> courses) {
        Map<UUID, Stats> stats = courseStats.load(courses.stream().map(Course::getId).toList());
        return courses.stream()
                .map(course -> summary(course, stats.getOrDefault(course.getId(), Stats.EMPTY)))
                .toList();
    }

    public CourseSummaryResponse summary(Course course, Stats stats) {
        return new CourseSummaryResponse(
                course.getId(),
                course.getSlug(),
                course.getTitle(),
                course.getSubtitle(),
                course.getInstructorId(),
                course.getInstructorName(),
                course.getCategory() == null ? null : course.getCategory().getSlug(),
                course.getCategory() == null ? null : course.getCategory().getName(),
                course.getPrice(),
                rating(course),
                course.getRatingCount(),
                course.getStudentCount(),
                stats.durationSeconds(),
                stats.lectureCount(),
                course.getLevel(),
                course.getLanguage(),
                thumbnailStorage.urlFor(course.getThumbnailKey()),
                course.getStatus(),
                course.getCreatedAt(),
                course.getUpdatedAt());
    }

    /**
     * The whole course.
     *
     * @param ownerView true for the instructor: every lecture, every article text, the rejection reason.
     *                  false for the public page: READY lectures only, article text only for free previews.
     */
    public CourseDetailResponse detail(Course course, boolean ownerView, InstructorInfo instructor) {
        Stats stats = courseStats.of(course.getId());
        return new CourseDetailResponse(
                course.getId(),
                course.getSlug(),
                course.getTitle(),
                course.getSubtitle(),
                course.getDescription(),
                course.getInstructorId(),
                course.getInstructorName(),
                course.getCategory() == null ? null : course.getCategory().getSlug(),
                course.getCategory() == null ? null : course.getCategory().getName(),
                course.getPrice(),
                rating(course),
                course.getRatingCount(),
                course.getStudentCount(),
                stats.durationSeconds(),
                stats.lectureCount(),
                course.getLevel(),
                course.getLanguage(),
                thumbnailStorage.urlFor(course.getThumbnailKey()),
                ownerView ? course.getThumbnailKey() : null,
                course.getStatus(),
                ownerView ? course.getRejectionReason() : null,
                List.copyOf(course.getLearningPoints()),
                List.copyOf(course.getRequirements()),
                sections(course.getId(), ownerView),
                instructor,
                course.ratingBreakdownPercent(),
                course.getCreatedAt(),
                course.getUpdatedAt());
    }

    public List<SectionResponse> sections(UUID courseId, boolean ownerView) {
        List<Section> sections = sectionRepository.findByCourseIdOrderByPositionAsc(courseId);
        Map<UUID, List<Lecture>> lecturesBySection = lectureRepository.findByCourseId(courseId).stream()
                .filter(lecture -> ownerView || lecture.getStatus() == LectureStatus.READY)
                .sorted(Comparator.comparingInt(Lecture::getPosition))
                .collect(Collectors.groupingBy(Lecture::getSectionId));

        List<SectionResponse> result = new ArrayList<>();
        for (Section section : sections) {
            List<LectureResponse> lectures = lecturesBySection.getOrDefault(section.getId(), List.of()).stream()
                    .map(lecture -> lecture(lecture, ownerView))
                    .toList();
            result.add(new SectionResponse(section.getId(), section.getTitle(), lectures));
        }
        return result;
    }

    public static LectureResponse lecture(Lecture lecture, boolean ownerView) {
        boolean showArticle = lecture.getType() == LectureType.ARTICLE && (ownerView || lecture.isFreePreview());
        return new LectureResponse(
                lecture.getId(),
                lecture.getTitle(),
                lecture.getType(),
                lecture.getDurationSeconds(),
                lecture.isFreePreview(),
                lecture.getStatus(),
                showArticle ? lecture.getArticle() : null,
                ownerView ? lecture.getVideoName() : null);
    }

    private static BigDecimal rating(Course course) {
        return course.getRatingAverage().setScale(1, RoundingMode.HALF_UP);
    }
}
