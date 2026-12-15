package com.elearning.course.internal;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;

import com.elearning.course.AbstractIntegrationTest;
import com.elearning.course.TestJwtConfig;
import org.junit.jupiter.api.Test;

class InternalCourseApiTest extends AbstractIntegrationTest {

    private static final String KEY = "dev-internal-api-key-change-me";

    private UUID insertCourse(String price) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into courses (id, slug, instructor_id, instructor_name, title, level, language, price, status,
                                     created_at, updated_at)
                values (?, ?, ?, 'Teacher', 'Internal course', 'ALL_LEVELS', 'English', ?::numeric, 'PUBLISHED', now(), now())
                """, id, "internal-" + id, UUID.randomUUID(), price);
        return id;
    }

    @Test
    void returnsCourseWithKey() {
        UUID id = insertCourse("12.50");
        Reply reply = getInternal("/internal/courses/" + id, KEY);
        assertThat(reply.status()).isEqualTo(200);
        assertThat(reply.json().get("title")).isEqualTo("Internal course");
        assertThat(reply.json().get("status")).isEqualTo("PUBLISHED");
    }

    @Test
    void refusesWithoutKeyOrWithUserToken() {
        UUID id = insertCourse("1");
        assertThat(getInternal("/internal/courses/" + id, "wrong").status()).isIn(401, 403);
        String token = TestJwtConfig.token(UUID.randomUUID().toString(), "a@b.c", "A", "ADMIN");
        assertThat(get("/internal/courses/" + id, token).status()).isIn(401, 403);
    }

    @Test
    void manyAndMissing() {
        UUID a = insertCourse("1");
        UUID b = insertCourse("2");
        Reply reply = getInternal("/internal/courses?ids=" + a + "," + b + "," + UUID.randomUUID(), KEY);
        assertThat(reply.status()).isEqualTo(200);
        assertThat(reply.body()).contains(a.toString(), b.toString());
        assertThat(getInternal("/internal/courses/" + UUID.randomUUID(), KEY).status()).isEqualTo(404);
    }
}
