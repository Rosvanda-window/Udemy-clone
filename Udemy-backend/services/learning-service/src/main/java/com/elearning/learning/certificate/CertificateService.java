package com.elearning.learning.certificate;

import java.util.UUID;

import com.elearning.common.error.ApiException;
import com.elearning.learning.client.CourseServiceClient;
import com.elearning.learning.enrollment.Enrollment;
import com.elearning.learning.enrollment.EnrollmentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Makes the certificate once per learner and course, and gives a temporary download link. */
@Service
public class CertificateService {

    private static final Logger log = LoggerFactory.getLogger(CertificateService.class);

    private final EnrollmentRepository enrollmentRepository;
    private final CourseServiceClient courseClient;
    private final CertificateStorage storage;

    CertificateService(EnrollmentRepository enrollmentRepository, CourseServiceClient courseClient, CertificateStorage storage) {
        this.enrollmentRepository = enrollmentRepository;
        this.courseClient = courseClient;
        this.storage = storage;
    }

    /**
     * Called when a course is completed. If the storage is down we only log it: the learner still finished,
     * and the certificate is made later, when they ask for the download.
     */
    public void issueAfterCompletion(Enrollment enrollment, Jwt jwt) {
        try {
            generate(enrollment, jwt);
        } catch (RuntimeException e) {
            log.warn("Certificate for enrollment {} was not made yet: {}", enrollment.getId(), e.getMessage());
        }
    }

    @Transactional
    public CertificateStorage.DownloadLink download(Jwt jwt, UUID courseId) {
        UUID userId = UUID.fromString(jwt.getSubject());
        Enrollment enrollment = enrollmentRepository.findForUpdate(userId, courseId)
                .orElseThrow(() -> ApiException.notFound("NOT_ENROLLED", "You are not enrolled in this course."));
        if (!enrollment.isCompleted()) {
            throw ApiException.conflict("COURSE_NOT_COMPLETED", "Finish every lecture to get your certificate.");
        }
        try {
            String key = CertificateStorage.keyFor(userId, courseId);
            if (enrollment.getCertificateKey() == null || !storage.exists(key)) {
                generate(enrollment, jwt);
            }
            return storage.downloadLink(key, "certificate.pdf");
        } catch (ApiException e) {
            throw e;
        } catch (RuntimeException e) {
            log.warn("Certificate download failed: {}", e.getMessage());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "CERTIFICATE_STORAGE_UNAVAILABLE",
                    "We could not prepare your certificate. Please try again in a moment.");
        }
    }

    private void generate(Enrollment enrollment, Jwt jwt) {
        CourseServiceClient.CourseInfo course = courseClient.course(enrollment.getCourseId())
                .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
        String name = jwt.getClaimAsString("name");
        String learner = name == null || name.isBlank() ? "Learner" : name;
        String certificateId = "CERT-" + enrollment.getId().toString().substring(0, 8).toUpperCase();
        byte[] pdf = CertificatePdf.render(learner, course.title(), course.instructorName(),
                enrollment.getCompletedAt(), certificateId);
        String key = CertificateStorage.keyFor(enrollment.getUserId(), enrollment.getCourseId());
        storage.put(key, pdf);
        enrollment.attachCertificate(key);
    }
}
