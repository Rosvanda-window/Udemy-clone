package com.elearning.user.profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.elearning.user.AbstractIntegrationTest;
import com.elearning.user.TestJwtConfig;
import org.junit.jupiter.api.Test;

class UserProfileApiTest extends AbstractIntegrationTest {

    @Test
    void requestWithoutTokenIsRejected() {
        assertThat(get("/api/v1/users/me", null).status()).isEqualTo(401);
    }

    @Test
    void firstCallCreatesTheProfileOnceAndPublishesOneEvent() {
        UUID id = UUID.randomUUID();
        String token = TestJwtConfig.token(id.toString(), id + "@test.local", "Ann Learner", "LEARNER");

        Reply first = get("/api/v1/users/me", token);
        Reply second = get("/api/v1/users/me", token);

        assertThat(first.status()).isEqualTo(200);
        assertThat(first.json().get("id")).isEqualTo(id.toString());
        assertThat(first.json().get("name")).isEqualTo("Ann Learner");
        assertThat(((List<?>) first.json().get("roles")).get(0)).isEqualTo("LEARNER");
        assertThat(second.status()).isEqualTo(200);
        assertThat(outboxCount("user.registered", id)).isEqualTo(1);
    }

    @Test
    void profileCanBeEdited() {
        UUID id = UUID.randomUUID();
        String token = TestJwtConfig.token(id.toString(), id + "@test.local", "Old Name", "LEARNER");

        Reply updated = put("/api/v1/users/me", token,
                "{\"name\":\"New Name\",\"headline\":\"Java teacher\",\"bio\":\"Ten years of Spring.\"}");
        Reply read = get("/api/v1/users/me", token);

        assertThat(updated.status()).isEqualTo(200);
        assertThat(read.json().get("name")).isEqualTo("New Name");
        assertThat(read.json().get("headline")).isEqualTo("Java teacher");
    }

    @Test
    void blankNameIsRejected() {
        UUID id = UUID.randomUUID();
        String token = TestJwtConfig.token(id.toString(), id + "@test.local", "Ann", "LEARNER");

        assertThat(put("/api/v1/users/me", token, "{\"name\":\"  \"}").status()).isEqualTo(400);
    }

    @Test
    void avatarUploadGivesAKeyInsideTheUsersOwnFolder() {
        UUID id = UUID.randomUUID();
        String token = TestJwtConfig.token(id.toString(), id + "@test.local", "Ann", "LEARNER");

        Reply reply = post("/api/v1/users/me/avatar-upload", token, "{\"contentType\":\"image/png\"}");

        assertThat(reply.status()).isEqualTo(200);
        assertThat(String.valueOf(reply.json().get("key"))).startsWith("avatars/" + id + "/");
        assertThat(String.valueOf(reply.json().get("uploadUrl"))).contains("avatars/" + id);
    }

    @Test
    void avatarUploadRejectsOtherFileTypes() {
        UUID id = UUID.randomUUID();
        String token = TestJwtConfig.token(id.toString(), id + "@test.local", "Ann", "LEARNER");

        assertThat(post("/api/v1/users/me/avatar-upload", token, "{\"contentType\":\"image/gif\"}").status())
                .isEqualTo(400);
    }

    @Test
    void avatarKeyOfAnotherUserIsRejected() {
        UUID id = UUID.randomUUID();
        String token = TestJwtConfig.token(id.toString(), id + "@test.local", "Ann", "LEARNER");
        String otherKey = "avatars/" + UUID.randomUUID() + "/x.png";

        Reply reply = put("/api/v1/users/me", token, "{\"name\":\"Ann\",\"avatarKey\":\"" + otherKey + "\"}");

        assertThat(reply.status()).isEqualTo(400);
        assertThat(reply.json().get("code")).isEqualTo("AVATAR_KEY_INVALID");
    }

    @Test
    void internalProfileNeedsTheInternalKey() {
        UUID id = UUID.randomUUID();
        get("/api/v1/users/me", TestJwtConfig.token(id.toString(), id + "@test.local", "Ann", "LEARNER"));

        assertThat(get("/internal/users/" + id + "/public-profile", null).status()).isEqualTo(401);
        assertThat(getInternal("/internal/users/" + id + "/public-profile", "wrong").status()).isEqualTo(401);

        Reply ok = getInternal("/internal/users/" + id + "/public-profile", "dev-internal-api-key-change-me");
        assertThat(ok.status()).isEqualTo(200);
        assertThat(ok.json().get("name")).isEqualTo("Ann");
        assertThat(ok.json()).doesNotContainKey("email");
    }

    @Test
    void onlyAdminCanListUsers() {
        UUID id = UUID.randomUUID();
        String learner = TestJwtConfig.token(id.toString(), id + "@test.local", "Zed Learner", "LEARNER");
        String admin = TestJwtConfig.token(UUID.randomUUID().toString(), "admin@test.local", "Ada", "ADMIN");
        get("/api/v1/users/me", learner);

        assertThat(get("/api/v1/users", learner).status()).isEqualTo(403);
        Reply list = get("/api/v1/users?q=" + id, admin);
        assertThat(list.status()).isEqualTo(200);
        assertThat(list.body()).contains(id.toString());
    }


    @Test
    void adminUsersListShowsRolesFromKeycloak() {
        UUID learnerId = UUID.randomUUID();
        UUID teacherId = UUID.randomUUID();
        String admin = TestJwtConfig.token(UUID.randomUUID().toString(), "admin@test.local", "Ada", "ADMIN");
        get("/api/v1/users/me", TestJwtConfig.token(learnerId.toString(), learnerId + "@test.local", "Lee", "LEARNER"));
        get("/api/v1/users/me", TestJwtConfig.token(teacherId.toString(), teacherId + "@test.local", "Tia", "LEARNER"));
        when(keycloak.userIdsWithRealmRole("ADMIN")).thenReturn(Set.of());
        when(keycloak.userIdsWithRealmRole("INSTRUCTOR")).thenReturn(Set.of(teacherId));

        Reply learnerRow = get("/api/v1/users?q=" + learnerId, admin);
        Reply teacherRow = get("/api/v1/users?q=" + teacherId, admin);

        assertThat(rolesOfFirstRow(learnerRow)).containsExactly("LEARNER");
        assertThat(rolesOfFirstRow(teacherRow)).containsExactly("INSTRUCTOR");
    }

    private static List<String> rolesOfFirstRow(Reply reply) {
        Map<?, ?> row = (Map<?, ?>) ((List<?>) reply.json().get("items")).get(0);
        return ((List<?>) row.get("roles")).stream().map(String::valueOf).toList();
    }

    @Test
    void adminUsersListStillWorksWhenKeycloakDoesNotAnswer() {
        UUID id = UUID.randomUUID();
        String admin = TestJwtConfig.token(UUID.randomUUID().toString(), "admin@test.local", "Ada", "ADMIN");
        get("/api/v1/users/me", TestJwtConfig.token(id.toString(), id + "@test.local", "Ned", "LEARNER"));
        when(keycloak.userIdsWithRealmRole("ADMIN")).thenThrow(new IllegalStateException("down"));

        Reply list = get("/api/v1/users?q=" + id, admin);

        assertThat(list.status()).isEqualTo(200);
        assertThat(((List<?>) ((Map<?, ?>) ((List<?>) list.json().get("items")).get(0)).get("roles"))).isEmpty();
    }
}
