package com.elearning.course.internal;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.course.course.Course;
import com.elearning.course.course.CourseRepository;
import com.elearning.course.course.CourseStatus;
import com.elearning.course.course.Lecture;
import com.elearning.course.course.LectureRepository;
import com.elearning.course.course.LectureStatus;
import com.elearning.course.course.LectureType;
import com.elearning.course.course.Section;
import com.elearning.course.course.SectionRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** For other services only (order, learning). The gateway never routes /internal/**; callers send X-Internal-Key. */
@RestController
@RequestMapping("/internal/courses")
@Transactional(readOnly = true)
public class InternalCourseController {

    public record InternalCourse(UUID id, String slug, String title, BigDecimal price, CourseStatus status,
                                 UUID instructorId, String instructorName) {
        static InternalCourse from(Course course) {
            return new InternalCourse(course.getId(), course.getSlug(), course.getTitle(), course.getPrice(),
                    course.getStatus(), course.getInstructorId(), course.getInstructorName());
        }
    }

    /** One lecture of a course, in curriculum order ({@code order} starts at 0). */
    public record InternalLecture(UUID id, UUID sectionId, String title, LectureType type, int durationSeconds,
                                  LectureStatus status, int order) {
    }

    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final LectureRepository lectureRepository;

    InternalCourseController(CourseRepository courseRepository, SectionRepository sectionRepository,
                             LectureRepository lectureRepository) {
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.lectureRepository = lectureRepository;
    }

    @GetMapping("/{id}")
    public InternalCourse get(@PathVariable UUID id) {
        return courseRepository.findById(id).map(InternalCourse::from)
                .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
    }

    /** Several courses at once. Ids that do not exist are left out. */
    @GetMapping
    public List<InternalCourse> getMany(@RequestParam List<UUID> ids) {
        return courseRepository.findByIdIn(ids).stream().map(InternalCourse::from).toList();
    }

    @GetMapping("/{id}/lectures")
    public List<InternalLecture> lectures(@PathVariable UUID id) {
        if (!courseRepository.existsById(id)) {
            throw ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course.");
        }
        List<Section> sections = sectionRepository.findByCourseIdOrderByPositionAsc(id);
        List<Lecture> lectures = lectureRepository.findByCourseId(id);
        List<InternalLecture> result = new java.util.ArrayList<>();
        int order = 0;
        for (Section section : sections) {
            List<Lecture> inSection = lectures.stream()
                    .filter(lecture -> lecture.getSectionId().equals(section.getId()))
                    .sorted(Comparator.comparingInt(Lecture::getPosition))
                    .toList();
            for (Lecture lecture : inSection) {
                result.add(new InternalLecture(lecture.getId(), section.getId(), lecture.getTitle(), lecture.getType(),
                        lecture.getDurationSeconds(), lecture.getStatus(), order++));
            }
        }
        return result;
    }
}
