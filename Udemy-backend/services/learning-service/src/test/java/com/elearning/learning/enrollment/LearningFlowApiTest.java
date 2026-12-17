package com.elearning.learning.enrollment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.elearning.common.event.EventRoutingKeys;
import com.elearning.common.event.OrderPaidEvent;
import com.elearning.learning.AbstractIntegrationTest;
import com.elearning.learning.TestJwtConfig;
import com.elearning.learning.certificate.CertificateStorage;
import com.elearning.learning.client.CourseServiceClient;
import com.elearning.learning.events.OrderPaidListener;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.json.JsonMapper;

/** Enrolling from a paid order, progress, the certificate and reviews, all in one learner story. */
class LearningFlowApiTest extends AbstractIntegrationTest {

    private static final String KEY = "dev-internal-api-key-change-me";

    @Autowired
    OrderPaidListener listener;

    @Autowired
    JsonMapper jsonMapper;

    private final UUID userId = UUID.randomUUID();
    private final UUID courseId = UUID.randomUUID();
    private final UUID lecture1 = UUID.randomUUID();
    private final UUID lecture2 = UUID.randomUUID();
    private final String learner = TestJwtConfig.token(userId.toString(), "learner@rean.test", "Sok Dara", "STUDENT");
    private final String stranger = TestJwtConfig.token(UUID.randomUUID().toString(), "x@rean.test", "Stranger", "STUDENT");

    @BeforeEach
    void courseExists() {
        CourseServiceClient.CourseInfo info = new CourseServiceClient.CourseInfo(courseId, "java-" + courseId,
                "Java for Beginners", new BigDecimal("10.00"), "PUBLISHED", UUID.randomUUID(), "Dr. Chan");
        when(courses.course(courseId)).thenReturn(Optional.of(info));
        when(courses.courses(anyCollection())).thenReturn(List.of(info));
        when(courses.readyLectureIds(courseId)).thenReturn(Set.of(lecture1, lecture2));
        when(certificateStorage.downloadLink(any(), any())).thenReturn(new CertificateStorage.DownloadLink("https://s3.test/cert.pdf", 600));
        when(certificateStorage.exists(any())).thenReturn(true);
    }

    @Test
    void adminSeesEnrollmentStats() {
        pay(userId);
        String admin = TestJwtConfig.token(UUID.randomUUID().toString(), "admin@rean.test", "Admin", "ADMIN");

        assertThat(get("/api/v1/admin/enrollments/stats", learner).status()).isEqualTo(403);
        assertThat(get("/api/v1/admin/enrollments/stats", null).status()).isEqualTo(401);

        Reply stats = get("/api/v1/admin/enrollments/stats?days=7", admin);
        assertThat(stats.status()).isEqualTo(200);
        assertThat(((Number) stats.json().get("total")).longValue()).isGreaterThanOrEqualTo(1);
        List<?> perDay = (List<?>) stats.json().get("perDay");
        assertThat(perDay).isNotEmpty();
        assertThat(((Map<?, ?>) perDay.get(perDay.size() - 1)).get("date"))
                .isEqualTo(java.time.LocalDate.now(java.time.ZoneOffset.UTC).toString());
    }

    private void pay(UUID user) {
        OrderPaidEvent event = OrderPaidEvent.of(UUID.randomUUID(), "ORD-20261201-000001", user, "learner@rean.test", "Sok Dara",
                new BigDecimal("10.00"), List.of(new OrderPaidEvent.Item(courseId, "Java for Beginners", UUID.randomUUID(), new BigDecimal("10.00"))));
        deliver(event);
    }

    private void deliver(OrderPaidEvent event) {
        Message message = MessageBuilder.withBody(jsonMapper.writeValueAsBytes(event))
                .setContentType("application/json")
                .setHeader("eventType", EventRoutingKeys.ORDER_PAID)
                .build();
        listener.on(message);
        listener.on(message); // the same message twice must not enroll twice
    }

    private void enroll() {
        pay(userId);
    }

    @Test
    void paidOrderEnrollsOnceAndPublishesEvent() {
        enroll();
        Integer count = jdbc.queryForObject("select count(*) from enrollments where user_id = ? and course_id = ?", Integer.class, userId, courseId);
        assertThat(count).isEqualTo(1);
        assertThat(outboxCount("enrollment.created", userId)).isEqualTo(1);

        assertThat(getInternal("/internal/enrollments/check?userId=" + userId + "&courseId=" + courseId, KEY).json().get("enrolled")).isEqualTo(true);
        assertThat(getInternal("/internal/enrollments/check?userId=" + UUID.randomUUID() + "&courseId=" + courseId, KEY).json().get("enrolled")).isEqualTo(false);
        assertThat(getInternal("/internal/enrollments/check?userId=" + userId + "&courseId=" + courseId, "wrong").status()).isIn(401, 403);
    }

    @Test
    void sameCourseBoughtAgainDoesNotEnrollTwice() {
        enroll();
        // A different order for the same course.
        pay(userId);
        Integer count = jdbc.queryForObject("select count(*) from enrollments where user_id = ? and course_id = ?", Integer.class, userId, courseId);
        assertThat(count).isEqualTo(1);
    }

    @Test
    void myLearningListsCoursesWithProgress() {
        enroll();
        Reply reply = get("/api/v1/enrollments/me", learner);
        assertThat(reply.status()).isEqualTo(200);
        assertThat(reply.body()).contains("Java for Beginners", "Dr. Chan");
        assertThat(((Map<?, ?>) ((List<?>) reply.json().get("items")).get(0)).get("percent")).isEqualTo(0);
        assertThat(get("/api/v1/enrollments/me", null).status()).isEqualTo(401);
    }

    @Test
    void classroomIsOnlyForEnrolledLearners() {
        enroll();
        assertThat(get("/api/v1/enrollments/" + courseId, learner).status()).isEqualTo(200);
        Reply denied = get("/api/v1/enrollments/" + courseId, stranger);
        assertThat(denied.status()).isEqualTo(404);
        assertThat(denied.json().get("code")).isEqualTo("NOT_ENROLLED");
    }

    @Test
    void finishingEveryLectureCompletesTheCourseOnce() {
        enroll();
        Reply first = put("/api/v1/progress/" + courseId + "/lectures/" + lecture1, learner, "{\"done\":true}");
        assertThat(first.status()).isEqualTo(200);
        assertThat(first.json().get("percent")).isEqualTo(50);
        assertThat(first.json().get("finished")).isEqualTo(false);

        // Marking the same lecture again changes nothing.
        assertThat(put("/api/v1/progress/" + courseId + "/lectures/" + lecture1, learner, "{\"done\":true}").json().get("percent")).isEqualTo(50);

        Reply last = put("/api/v1/progress/" + courseId + "/lectures/" + lecture2, learner, "{\"done\":true}");
        assertThat(last.json().get("percent")).isEqualTo(100);
        assertThat(last.json().get("finished")).isEqualTo(true);
        assertThat(outboxCount("course.completed", userId)).isEqualTo(1);
        verify(certificateStorage).put(eq(CertificateStorage.keyFor(userId, courseId)), any());

        // Un-marking and marking again must not complete a second time.
        put("/api/v1/progress/" + courseId + "/lectures/" + lecture2, learner, "{\"done\":false}");
        put("/api/v1/progress/" + courseId + "/lectures/" + lecture2, learner, "{\"done\":true}");
        assertThat(outboxCount("course.completed", userId)).isEqualTo(1);
    }

    @Test
    void unknownLectureAndStrangersAreRefused() {
        enroll();
        assertThat(put("/api/v1/progress/" + courseId + "/lectures/" + UUID.randomUUID(), learner, "{\"done\":true}").status()).isEqualTo(404);
        assertThat(put("/api/v1/progress/" + courseId + "/lectures/" + lecture1, stranger, "{\"done\":true}").status()).isEqualTo(404);
    }

    @Test
    void certificateOnlyAfterCompletion() {
        enroll();
        Reply early = get("/api/v1/certificates/" + courseId, learner);
        assertThat(early.status()).isEqualTo(409);
        assertThat(early.json().get("code")).isEqualTo("COURSE_NOT_COMPLETED");
        verify(certificateStorage, never()).put(any(), any());

        put("/api/v1/progress/" + courseId + "/lectures/" + lecture1, learner, "{\"done\":true}");
        put("/api/v1/progress/" + courseId + "/lectures/" + lecture2, learner, "{\"done\":true}");
        Reply link = get("/api/v1/certificates/" + courseId, learner);
        assertThat(link.status()).isEqualTo(200);
        assertThat(link.json().get("url")).isEqualTo("https://s3.test/cert.pdf");
    }

    @Test
    void lastLectureIsRemembered() {
        enroll();
        assertThat(put("/api/v1/enrollments/" + courseId + "/last-lecture/" + lecture2, learner, null).status()).isEqualTo(204);
        assertThat(get("/api/v1/enrollments/" + courseId, learner).json().get("lastLectureId")).isEqualTo(lecture2.toString());
    }

    @Test
    void reviewsNeedEnrollmentAndCanBeEdited() {
        String body = "{\"rating\":5,\"text\":\"Great\"}";
        Reply denied = put("/api/v1/courses/" + courseId + "/reviews/me", stranger, body);
        assertThat(denied.status()).isEqualTo(403);
        assertThat(denied.json().get("code")).isEqualTo("NOT_ENROLLED");

        enroll();
        assertThat(get("/api/v1/courses/" + courseId + "/reviews/me", learner).status()).isEqualTo(204);
        assertThat(put("/api/v1/courses/" + courseId + "/reviews/me", learner, body).status()).isEqualTo(200);
        assertThat(outboxCount("review.created", courseId)).isEqualTo(1);

        // Edit: other stars give review.updated, the same stars do not.
        assertThat(put("/api/v1/courses/" + courseId + "/reviews/me", learner, "{\"rating\":3,\"text\":\"Okay\"}").status()).isEqualTo(200);
        assertThat(outboxCount("review.updated", courseId)).isEqualTo(1);
        put("/api/v1/courses/" + courseId + "/reviews/me", learner, "{\"rating\":3,\"text\":\"Okay, better text\"}");
        assertThat(outboxCount("review.updated", courseId)).isEqualTo(1);

        // One review per learner.
        Integer rows = jdbc.queryForObject("select count(*) from reviews where course_id = ?", Integer.class, courseId);
        assertThat(rows).isEqualTo(1);

        // The list is public.
        Reply list = get("/api/v1/courses/" + courseId + "/reviews", null);
        assertThat(list.status()).isEqualTo(200);
        assertThat(list.body()).contains("Sok Dara", "Okay, better text");
    }

    @Test
    void invalidRatingIsRefused() {
        enroll();
        assertThat(put("/api/v1/courses/" + courseId + "/reviews/me", learner, "{\"rating\":6,\"text\":\"x\"}").status()).isEqualTo(400);
        assertThat(put("/api/v1/courses/" + courseId + "/reviews/me", learner, "{\"rating\":0}").status()).isEqualTo(400);
    }
}
