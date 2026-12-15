package com.elearning.course.media;

import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.course.client.LearningServiceClient;
import com.elearning.course.course.Course;
import com.elearning.course.course.CourseRepository;
import com.elearning.course.course.CourseStatus;
import com.elearning.course.course.Lecture;
import com.elearning.course.course.LectureRepository;
import com.elearning.course.course.LectureStatus;
import com.elearning.course.course.LectureType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Decides who may watch a lecture.
 * A free preview of a PUBLISHED course: everyone, no login. The course owner: always.
 * Anything else: a signed-in learner who is enrolled (learning-service tells us).
 */
@Service
public class PlaybackService {

    private final LectureRepository lectureRepository;
    private final CourseRepository courseRepository;
    private final LearningServiceClient learningClient;
    private final PlaybackTokenSigner signer;

    PlaybackService(LectureRepository lectureRepository,
                    CourseRepository courseRepository,
                    LearningServiceClient learningClient,
                    PlaybackTokenSigner signer) {
        this.lectureRepository = lectureRepository;
        this.courseRepository = courseRepository;
        this.learningClient = learningClient;
        this.signer = signer;
    }

    /** {@code jwt} is null when the visitor is not signed in. */
    @Transactional(readOnly = true)
    public PlaybackTokenSigner.PlaybackToken playback(UUID lectureId, Jwt jwt) {
        Lecture lecture = lectureRepository.findById(lectureId)
                .orElseThrow(() -> ApiException.notFound("LECTURE_NOT_FOUND", "We could not find this lecture."));
        Course course = courseRepository.findById(lecture.getCourseId())
                .orElseThrow(() -> ApiException.notFound("LECTURE_NOT_FOUND", "We could not find this lecture."));

        UUID userId = jwt == null ? null : UUID.fromString(jwt.getSubject());
        boolean owner = userId != null && userId.equals(course.getInstructorId());
        boolean publicPreview = lecture.isFreePreview() && course.getStatus() == CourseStatus.PUBLISHED;

        if (!owner && !publicPreview) {
            if (userId == null) {
                throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED",
                        "Sign in to watch this lecture.");
            }
            if (course.getStatus() != CourseStatus.PUBLISHED && course.getStatus() != CourseStatus.UNPUBLISHED) {
                throw ApiException.notFound("LECTURE_NOT_FOUND", "We could not find this lecture.");
            }
            if (!learningClient.isEnrolled(userId, course.getId())) {
                throw ApiException.forbidden("NOT_ENROLLED", "Enroll in this course to watch this lecture.");
            }
        }

        if (lecture.getType() != LectureType.VIDEO || lecture.getStatus() != LectureStatus.READY
                || lecture.getMuxPlaybackId() == null) {
            throw ApiException.conflict("LECTURE_NOT_PLAYABLE", "This lecture has no video that can be played yet.");
        }
        return signer.sign(lecture.getMuxPlaybackId());
    }
}
