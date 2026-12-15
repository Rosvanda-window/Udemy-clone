package com.elearning.user.instructor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.util.UUID;

import com.elearning.user.AbstractIntegrationTest;
import com.elearning.user.TestJwtConfig;
import org.junit.jupiter.api.Test;

class InstructorApplicationApiTest extends AbstractIntegrationTest {

    private static final String APPLY_BODY =
            "{\"headline\":\"Java teacher\",\"bio\":\"I teach Spring.\",\"expertise\":\"Spring Boot, JPA\"}";

    private static String learner(UUID id) {
        return TestJwtConfig.token(id.toString(), id + "@test.local", "Lea Learner", "LEARNER");
    }

    private static String admin() {
        UUID id = UUID.randomUUID();
        return TestJwtConfig.token(id.toString(), id + "@test.local", "Ada Admin", "ADMIN");
    }

    @Test
    void learnerCanApplyOnlyOnceWhilePending() {
        UUID id = UUID.randomUUID();

        Reply first = post("/api/v1/instructor-applications", learner(id), APPLY_BODY);
        Reply second = post("/api/v1/instructor-applications", learner(id), APPLY_BODY);

        assertThat(first.status()).isEqualTo(201);
        assertThat(first.json().get("status")).isEqualTo("PENDING");
        assertThat(second.status()).isEqualTo(409);
        assertThat(second.json().get("code")).isEqualTo("ALREADY_APPLIED");
    }

    @Test
    void instructorCannotApplyAgain() {
        UUID id = UUID.randomUUID();
        String token = TestJwtConfig.token(id.toString(), id + "@test.local", "Ian", "INSTRUCTOR");

        Reply reply = post("/api/v1/instructor-applications", token, APPLY_BODY);

        assertThat(reply.status()).isEqualTo(409);
        assertThat(reply.json().get("code")).isEqualTo("ALREADY_INSTRUCTOR");
    }

    @Test
    void myApplicationIsEmptyBeforeApplyingAndShownAfter() {
        UUID id = UUID.randomUUID();

        assertThat(get("/api/v1/instructor-applications/me", learner(id)).status()).isEqualTo(204);
        post("/api/v1/instructor-applications", learner(id), APPLY_BODY);

        Reply mine = get("/api/v1/instructor-applications/me", learner(id));
        assertThat(mine.status()).isEqualTo(200);
        assertThat(mine.json().get("headline")).isEqualTo("Java teacher");
    }

    @Test
    void onlyAdminCanSeeTheQueue() {
        assertThat(get("/api/v1/instructor-applications", learner(UUID.randomUUID())).status()).isEqualTo(403);

        UUID id = UUID.randomUUID();
        post("/api/v1/instructor-applications", learner(id), APPLY_BODY);
        Reply list = get("/api/v1/instructor-applications?status=PENDING&size=100", admin());

        assertThat(list.status()).isEqualTo(200);
        assertThat(list.body()).contains(id.toString());
    }

    @Test
    void adminApprovalAddsTheRoleAndPublishesTheEventOnce() {
        UUID id = UUID.randomUUID();
        String applicationId = String.valueOf(post("/api/v1/instructor-applications", learner(id), APPLY_BODY)
                .json().get("id"));

        Reply approved = post("/api/v1/instructor-applications/" + applicationId + "/approve", admin(), null);
        Reply again = post("/api/v1/instructor-applications/" + applicationId + "/approve", admin(), null);

        assertThat(approved.status()).isEqualTo(200);
        assertThat(approved.json().get("status")).isEqualTo("APPROVED");
        verify(keycloak, times(1)).addRealmRole(id, "INSTRUCTOR");
        assertThat(outboxCount("instructor.approved", id)).isEqualTo(1);
        assertThat(again.status()).isEqualTo(409);
        assertThat(again.json().get("code")).isEqualTo("ALREADY_REVIEWED");
    }

    @Test
    void learnerCannotApprove() {
        UUID id = UUID.randomUUID();
        String applicationId = String.valueOf(post("/api/v1/instructor-applications", learner(id), APPLY_BODY)
                .json().get("id"));

        assertThat(post("/api/v1/instructor-applications/" + applicationId + "/approve", learner(UUID.randomUUID()), null)
                .status()).isEqualTo(403);
    }

    @Test
    void rejectionNeedsAReasonAndLetsThePersonApplyAgain() {
        UUID id = UUID.randomUUID();
        String applicationId = String.valueOf(post("/api/v1/instructor-applications", learner(id), APPLY_BODY)
                .json().get("id"));
        String rejectUrl = "/api/v1/instructor-applications/" + applicationId + "/reject";

        assertThat(post(rejectUrl, admin(), "{\"reason\":\"  \"}").status()).isEqualTo(400);
        Reply rejected = post(rejectUrl, admin(), "{\"reason\":\"Please add a sample lesson.\"}");

        assertThat(rejected.status()).isEqualTo(200);
        assertThat(rejected.json().get("status")).isEqualTo("REJECTED");
        assertThat(rejected.json().get("reason")).isEqualTo("Please add a sample lesson.");
        assertThat(post("/api/v1/instructor-applications", learner(id), APPLY_BODY).status()).isEqualTo(201);
    }
}
