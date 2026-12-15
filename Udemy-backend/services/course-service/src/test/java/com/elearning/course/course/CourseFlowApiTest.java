package com.elearning.course.course;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.elearning.course.AbstractIntegrationTest;
import com.elearning.course.TestJwtConfig;
import com.elearning.course.media.MuxClient;
import org.junit.jupiter.api.Test;

/** The whole life of a course: draft, curriculum, review, catalog. */
class CourseFlowApiTest extends AbstractIntegrationTest {

    private final UUID instructorId = UUID.randomUUID();
    private final String instructor = TestJwtConfig.token(instructorId.toString(), "teacher@rean.test", "Teacher", "INSTRUCTOR");
    private final String otherInstructor = TestJwtConfig.token(UUID.randomUUID().toString(), "other@rean.test", "Other", "INSTRUCTOR");
    private final String admin = TestJwtConfig.token(UUID.randomUUID().toString(), "admin@rean.test", "Admin", "ADMIN");
    private final String student = TestJwtConfig.token(UUID.randomUUID().toString(), "student@rean.test", "Student", "STUDENT");

    private String categorySlug() {
        Reply created = post("/api/v1/admin/categories", admin, "{\"name\":\"Cat " + UUID.randomUUID() + "\"}");
        assertThat(created.status()).isEqualTo(201);
        return (String) created.json().get("slug");
    }

    private String courseBody(String title, String categorySlug, String price) {
        return "{\"title\":\"" + title + "\",\"description\":\"A real description\",\"categorySlug\":\"" + categorySlug
                + "\",\"price\":" + price + ",\"whatYouWillLearn\":[\"Learn A\"]}";
    }

    /** Creates a course that has one READY article lecture and a thumbnail, so it can be submitted. */
    private String readyCourse(String title, String categorySlug, String price) {
        Reply course = post("/api/v1/instructor/courses", instructor, courseBody(title, categorySlug, price));
        assertThat(course.status()).isEqualTo(201);
        String id = (String) course.json().get("id");
        Reply section = post("/api/v1/instructor/courses/" + id + "/sections", instructor, "{\"title\":\"Intro\"}");
        assertThat(section.status()).isEqualTo(201);
        Reply lecture = post("/api/v1/instructor/sections/" + section.json().get("id") + "/lectures", instructor,
                "{\"title\":\"Welcome\",\"type\":\"ARTICLE\",\"freePreview\":true,\"article\":\"Hello\"}");
        assertThat(lecture.status()).isEqualTo(201);
        jdbc.update("update courses set thumbnail_key = ? where id = ?", "thumbnails/" + id + "/t.png", UUID.fromString(id));
        return id;
    }

    @Test
    void instructorCreatesSubmitsAndAdminApproves() {
        String id = readyCourse("Java Basics", categorySlug(), "19.99");

        Reply submitted = post("/api/v1/instructor/courses/" + id + "/submit", instructor, null);
        assertThat(submitted.status()).isEqualTo(200);
        assertThat(submitted.json().get("status")).isEqualTo("IN_REVIEW");

        // While in review, the instructor cannot change the course.
        Reply edit = put("/api/v1/instructor/courses/" + id, instructor, courseBody("Changed", "x", "5"));
        assertThat(edit.status()).isEqualTo(409);

        Reply queue = get("/api/v1/admin/courses?status=IN_REVIEW", admin);
        assertThat(queue.status()).isEqualTo(200);
        assertThat(queue.body()).contains(id);

        Reply approved = post("/api/v1/admin/courses/" + id + "/approve", admin, null);
        assertThat(approved.status()).isEqualTo(200);
        assertThat(approved.json().get("status")).isEqualTo("PUBLISHED");
        assertThat(outboxCount("course.approved", id)).isEqualTo(1);

        // Approving twice is refused.
        Reply again = post("/api/v1/admin/courses/" + id + "/approve", admin, null);
        assertThat(again.status()).isEqualTo(409);
        assertThat(again.json().get("code")).isEqualTo("COURSE_NOT_IN_REVIEW");
    }

    @Test
    void submitTellsWhatIsMissing() {
        Reply course = post("/api/v1/instructor/courses", instructor, "{\"title\":\"Empty draft\"}");
        String id = (String) course.json().get("id");
        Reply submitted = post("/api/v1/instructor/courses/" + id + "/submit", instructor, null);
        assertThat(submitted.status()).isEqualTo(400);
        assertThat(submitted.json().get("code")).isEqualTo("COURSE_NOT_READY");
    }

    @Test
    void adminRejectsWithReasonAndInstructorCanSubmitAgain() {
        String id = readyCourse("To reject", categorySlug(), "0");
        post("/api/v1/instructor/courses/" + id + "/submit", instructor, null);

        assertThat(post("/api/v1/admin/courses/" + id + "/reject", admin, "{\"reason\":\"\"}").status()).isEqualTo(400);
        Reply rejected = post("/api/v1/admin/courses/" + id + "/reject", admin, "{\"reason\":\"Add more lectures\"}");
        assertThat(rejected.status()).isEqualTo(200);
        assertThat(rejected.json().get("status")).isEqualTo("REJECTED");
        assertThat(rejected.json().get("rejectionReason")).isEqualTo("Add more lectures");

        assertThat(post("/api/v1/instructor/courses/" + id + "/submit", instructor, null).status()).isEqualTo(200);
    }

    @Test
    void rolesAreChecked() {
        assertThat(post("/api/v1/instructor/courses", student, "{\"title\":\"X\"}").status()).isEqualTo(403);
        assertThat(post("/api/v1/instructor/courses", null, "{\"title\":\"X\"}").status()).isEqualTo(401);
        assertThat(get("/api/v1/admin/courses", instructor).status()).isEqualTo(403);
    }

    @Test
    void onlyTheOwnerCanChangeACourse() {
        String id = readyCourse("Mine", categorySlug(), "10");
        Reply reply = post("/api/v1/instructor/courses/" + id + "/sections", otherInstructor, "{\"title\":\"Hack\"}");
        assertThat(reply.status()).isEqualTo(403);
        assertThat(reply.json().get("code")).isEqualTo("NOT_COURSE_OWNER");
    }

    @Test
    void sectionsAndLecturesCanBeReordered() {
        String id = readyCourse("Order me", categorySlug(), "10");
        String s1 = (String) ((Map<?, ?>) ((List<?>) get("/api/v1/instructor/courses/" + id, instructor).json().get("sections")).get(0)).get("id");
        String s2 = (String) post("/api/v1/instructor/courses/" + id + "/sections", instructor, "{\"title\":\"Second\"}").json().get("id");

        Reply ok = put("/api/v1/instructor/courses/" + id + "/sections/order", instructor, "{\"ids\":[\"" + s2 + "\",\"" + s1 + "\"]}");
        assertThat(ok.status()).isEqualTo(204);
        List<?> sections = (List<?>) get("/api/v1/instructor/courses/" + id, instructor).json().get("sections");
        assertThat(((Map<?, ?>) sections.get(0)).get("id")).isEqualTo(s2);

        Reply bad = put("/api/v1/instructor/courses/" + id + "/sections/order", instructor, "{\"ids\":[\"" + s2 + "\"]}");
        assertThat(bad.status()).isEqualTo(400);
        assertThat(bad.json().get("code")).isEqualTo("ORDER_MISMATCH");
    }

    @Test
    void articleLectureNeedsText() {
        String id = readyCourse("Articles", categorySlug(), "10");
        String section = (String) post("/api/v1/instructor/courses/" + id + "/sections", instructor, "{\"title\":\"S\"}").json().get("id");
        Reply reply = post("/api/v1/instructor/sections/" + section + "/lectures", instructor,
                "{\"title\":\"Empty\",\"type\":\"ARTICLE\",\"freePreview\":false}");
        assertThat(reply.status()).isEqualTo(400);
        assertThat(reply.json().get("code")).isEqualTo("ARTICLE_EMPTY");
    }

    @Test
    void videoUploadStartsAMuxUpload() {
        when(mux.createDirectUpload()).thenReturn(new MuxClient.DirectUpload("up_1", "https://mux.test/upload/1"));
        String id = readyCourse("Videos", categorySlug(), "10");
        String section = (String) post("/api/v1/instructor/courses/" + id + "/sections", instructor, "{\"title\":\"V\"}").json().get("id");
        String lecture = (String) post("/api/v1/instructor/sections/" + section + "/lectures", instructor,
                "{\"title\":\"Video\",\"type\":\"VIDEO\",\"freePreview\":false}").json().get("id");

        Reply upload = post("/api/v1/instructor/lectures/" + lecture + "/video-upload", instructor, "{\"fileName\":\"intro.mp4\"}");
        assertThat(upload.status()).isEqualTo(200);
        assertThat(upload.json().get("uploadUrl")).isEqualTo("https://mux.test/upload/1");
        String status = jdbc.queryForObject("select status from lectures where id = ?", String.class, UUID.fromString(lecture));
        assertThat(status).isEqualTo("UPLOADING");
    }

    @Test
    void catalogShowsOnlyPublishedCoursesAndFilters() {
        String category = categorySlug();
        String freeId = readyCourse("Zebra Free Course", category, "0");
        String paidId = readyCourse("Zebra Paid Course", category, "49.50");
        String hiddenId = readyCourse("Zebra Hidden Course", category, "5");
        for (String id : List.of(freeId, paidId)) {
            post("/api/v1/instructor/courses/" + id + "/submit", instructor, null);
            post("/api/v1/admin/courses/" + id + "/approve", admin, null);
        }
        assertThat(hiddenId).isNotNull();

        // The catalog is public: no token.
        Reply all = get("/api/v1/catalog/courses?keyword=zebra&category=" + category, null);
        assertThat(all.status()).isEqualTo(200);
        assertThat(all.body()).contains(freeId, paidId).doesNotContain(hiddenId);
        assertThat(all.json().get("totalItems")).isEqualTo(2);

        Reply free = get("/api/v1/catalog/courses?keyword=zebra&priceType=free", null);
        assertThat(free.body()).contains(freeId).doesNotContain(paidId);

        Reply priceAsc = get("/api/v1/catalog/courses?keyword=zebra&sort=price-asc", null);
        assertThat(priceAsc.body().indexOf(freeId)).isLessThan(priceAsc.body().indexOf(paidId));

        assertThat(get("/api/v1/catalog/courses?sort=nonsense", null).status()).isEqualTo(400);
    }

    @Test
    void keywordWildcardsAreNotWildcards() {
        Reply reply = get("/api/v1/catalog/courses?keyword=%25", null);
        assertThat(reply.status()).isEqualTo(200);
        assertThat(reply.json().get("totalItems")).isEqualTo(0);
    }

    @Test
    void courseDetailIsPublicForPublishedCoursesOnly() {
        when(users.publicProfile(any())).thenReturn(java.util.Optional.empty());
        String id = readyCourse("Detail Course", categorySlug(), "10");
        String slug = (String) get("/api/v1/instructor/courses/" + id, instructor).json().get("slug");

        assertThat(get("/api/v1/catalog/courses/" + slug, null).status()).isEqualTo(404);

        post("/api/v1/instructor/courses/" + id + "/submit", instructor, null);
        post("/api/v1/admin/courses/" + id + "/approve", admin, null);

        Reply detail = get("/api/v1/catalog/courses/" + slug, null);
        assertThat(detail.status()).isEqualTo(200);
        assertThat(detail.json().get("title")).isEqualTo("Detail Course");
        assertThat(detail.json()).containsKey("instructor");
    }

    @Test
    void unpublishRemovesFromCatalog() {
        String id = readyCourse("Unpublish me", categorySlug(), "10");
        post("/api/v1/instructor/courses/" + id + "/submit", instructor, null);
        post("/api/v1/admin/courses/" + id + "/approve", admin, null);
        String slug = (String) get("/api/v1/instructor/courses/" + id, instructor).json().get("slug");

        assertThat(post("/api/v1/instructor/courses/" + id + "/unpublish", instructor, null).status()).isEqualTo(200);
        assertThat(get("/api/v1/catalog/courses/" + slug, null).status()).isEqualTo(404);
        assertThat(post("/api/v1/instructor/courses/" + id + "/publish", instructor, null).status()).isEqualTo(200);
        assertThat(get("/api/v1/catalog/courses/" + slug, null).status()).isEqualTo(200);
    }
}
