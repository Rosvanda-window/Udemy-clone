package com.elearning.learning.progress;

import java.util.Set;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.common.event.CourseCompletedEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.learning.certificate.CertificateService;
import com.elearning.learning.certificate.CertificateStorage;
import com.elearning.learning.client.CourseServiceClient;
import com.elearning.learning.enrollment.ClassroomResponse;
import com.elearning.learning.enrollment.Enrollment;
import com.elearning.learning.enrollment.EnrollmentRepository;
import com.elearning.learning.enrollment.LectureCompletion;
import com.elearning.learning.enrollment.LectureCompletionRepository;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ProgressService {

    private final EnrollmentRepository enrollmentRepository;
    private final LectureCompletionRepository completionRepository;
    private final CourseServiceClient courseClient;
    private final CertificateService certificateService;
    private final OutboxWriter outboxWriter;

    ProgressService(EnrollmentRepository enrollmentRepository,
                    LectureCompletionRepository completionRepository,
                    CourseServiceClient courseClient,
                    CertificateService certificateService,
                    OutboxWriter outboxWriter) {
        this.enrollmentRepository = enrollmentRepository;
        this.completionRepository = completionRepository;
        this.courseClient = courseClient;
        this.certificateService = certificateService;
        this.outboxWriter = outboxWriter;
    }

    /**
     * Marks a lecture done or not done. When the learner reaches 100% for the first time the course is completed:
     * the date is saved, the certificate is made, and {@code course.completed} is written. This happens once.
     */
    public ClassroomResponse mark(Jwt jwt, UUID courseId, UUID lectureId, boolean done) {
        UUID userId = UUID.fromString(jwt.getSubject());
        // The lock makes two quick calls (for example, the last two lectures) run one after the other.
        Enrollment enrollment = enrollmentRepository.findForUpdate(userId, courseId)
                .orElseThrow(() -> ApiException.notFound("NOT_ENROLLED", "You are not enrolled in this course."));

        Set<UUID> ready = courseClient.readyLectureIds(courseId);
        if (!ready.contains(lectureId)) {
            throw ApiException.notFound("LECTURE_NOT_FOUND", "We could not find this lecture.");
        }

        if (done) {
            if (!completionRepository.existsByEnrollmentIdAndLectureId(enrollment.getId(), lectureId)) {
                completionRepository.save(LectureCompletion.of(enrollment.getId(), lectureId));
            }
            enrollment.visit(lectureId);
        } else {
            completionRepository.remove(enrollment.getId(), lectureId);
        }
        completionRepository.flush();

        ProgressCalculator.Progress progress = ProgressCalculator.calculate(ready, completionRepository.lectureIds(enrollment.getId()));
        if (progress.percent() == 100 && enrollment.markCompleted()) {
            certificateService.issueAfterCompletion(enrollment, jwt);
            CourseServiceClient.CourseInfo course = courseClient.course(courseId)
                    .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
            String email = jwt.getClaimAsString("email");
            outboxWriter.write(CourseCompletedEvent.of(userId, email, courseId, course.title(),
                    CertificateStorage.keyFor(userId, courseId)));
        }
        return new ClassroomResponse(courseId, progress.completed(), enrollment.getLastLectureId(), progress.percent(),
                enrollment.isCompleted(), enrollment.isCompleted());
    }
}
