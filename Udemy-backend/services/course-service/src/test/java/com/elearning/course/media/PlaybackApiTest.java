package com.elearning.course.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.UUID;

import com.elearning.course.AbstractIntegrationTest;
import com.elearning.course.TestJwtConfig;
import com.elearning.common.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.HttpStatus;

/** Who may watch a lecture. The token signer is faked, so no Mux key is needed. */
class PlaybackApiTest extends AbstractIntegrationTest {

    @MockitoBean
    PlaybackTokenSigner signer;

    private final UUID instructorId = UUID.randomUUID();
    private final UUID studentId = UUID.randomUUID();
    private final String studentToken = TestJwtConfig.token(studentId.toString(), "s@rean.test", "Student", "STUDENT");
    private final String instructorToken = TestJwtConfig.token(instructorId.toString(), "t@rean.test", "Teacher", "INSTRUCTOR");

    /** Inserts a course with one ready video lecture straight into the database. */
    private UUID[] videoLecture(String status, boolean freePreview) {
        UUID courseId = UUID.randomUUID();
        UUID sectionId = UUID.randomUUID();
        UUID lectureId = UUID.randomUUID();
        jdbc.update("""
                insert into courses (id, slug, instructor_id, instructor_name, title, level, language, price, status,
                                     created_at, updated_at)
                values (?, ?, ?, 'Teacher', 'Playback course', 'ALL_LEVELS', 'English', 10, ?, now(), now())
                """, courseId, "playback-" + courseId, instructorId, status);
        jdbc.update("insert into sections (id, course_id, title, position, created_at, updated_at) values (?, ?, 'S', 0, now(), now())",
                sectionId, courseId);
        jdbc.update("""
                insert into lectures (id, section_id, course_id, title, type, position, free_preview, status,
                                      duration_seconds, mux_playback_id, created_at, updated_at)
                values (?, ?, ?, 'L', 'VIDEO', 0, ?, 'READY', 60, 'pb_1', now(), now())
                """, lectureId, sectionId, courseId, freePreview);
        return new UUID[] {courseId, lectureId};
    }

    private void signerWorks() {
        when(signer.sign(any())).thenReturn(new PlaybackTokenSigner.PlaybackToken("pb_1", "jwt", 3600));
    }

    @Test
    void freePreviewNeedsNoLogin() {
        signerWorks();
        UUID[] ids = videoLecture("PUBLISHED", true);
        Reply reply = get("/api/v1/lectures/" + ids[1] + "/playback", null);
        assertThat(reply.status()).isEqualTo(200);
        assertThat(reply.json().get("playbackId")).isEqualTo("pb_1");
    }

    @Test
    void paidLectureNeedsLogin() {
        signerWorks();
        UUID[] ids = videoLecture("PUBLISHED", false);
        assertThat(get("/api/v1/lectures/" + ids[1] + "/playback", null).status()).isEqualTo(401);
    }

    @Test
    void enrolledStudentCanWatchOthersCannot() {
        signerWorks();
        UUID[] ids = videoLecture("PUBLISHED", false);
        when(learning.isEnrolled(studentId, ids[0])).thenReturn(true);
        assertThat(get("/api/v1/lectures/" + ids[1] + "/playback", studentToken).status()).isEqualTo(200);

        when(learning.isEnrolled(studentId, ids[0])).thenReturn(false);
        Reply denied = get("/api/v1/lectures/" + ids[1] + "/playback", studentToken);
        assertThat(denied.status()).isEqualTo(403);
        assertThat(denied.json().get("code")).isEqualTo("NOT_ENROLLED");
    }

    @Test
    void ownerCanAlwaysWatch() {
        signerWorks();
        UUID[] ids = videoLecture("DRAFT", false);
        assertThat(get("/api/v1/lectures/" + ids[1] + "/playback", instructorToken).status()).isEqualTo(200);
    }

    @Test
    void learningServiceDownGives503() {
        signerWorks();
        UUID[] ids = videoLecture("PUBLISHED", false);
        when(learning.isEnrolled(eq(studentId), any())).thenThrow(
                new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "ENROLLMENT_CHECK_UNAVAILABLE", "down"));
        Reply reply = get("/api/v1/lectures/" + ids[1] + "/playback", studentToken);
        assertThat(reply.status()).isEqualTo(503);
        assertThat(reply.json().get("code")).isEqualTo("ENROLLMENT_CHECK_UNAVAILABLE");
        assertThat(Instant.now()).isNotNull();
    }
}
