package com.elearning.order.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.UUID;

import com.elearning.order.AbstractIntegrationTest;
import com.elearning.order.TestJwtConfig;
import org.junit.jupiter.api.Test;

/** The numbers an instructor sees. Orders are inserted directly, so each number is known in advance. */
class DashboardApiTest extends AbstractIntegrationTest {

    private final UUID instructorId = UUID.randomUUID();
    private final String instructor = TestJwtConfig.token(instructorId.toString(), "t@rean.test", "Teacher", "INSTRUCTOR");
    private final String learner = TestJwtConfig.token(UUID.randomUUID().toString(), "l@rean.test", "Learner", "STUDENT");

    private void order(UUID buyer, String status, Instant paidAt, UUID courseId, String title, String price, String earning) {
        UUID orderId = UUID.randomUUID();
        jdbc.update("""
                insert into orders (id, order_number, user_id, buyer_email, buyer_name, status, total, paid_at, created_at, updated_at)
                values (?, ?, ?, 'b@rean.test', 'Buyer', ?, ?::numeric, ?, now(), now())
                """, orderId, "ORD-" + orderId.toString().substring(0, 8), buyer, status, price,
                paidAt == null ? null : java.sql.Timestamp.from(paidAt));
        jdbc.update("""
                insert into order_items (id, order_id, course_id, course_title, instructor_id, price, instructor_earning)
                values (?, ?, ?, ?, ?, ?::numeric, ?::numeric)
                """, UUID.randomUUID(), orderId, courseId, title, instructorId, price, earning);
    }

    @Test
    @SuppressWarnings("unchecked")
    void summaryCountsOnlyPaidOrders() {
        UUID java = UUID.randomUUID();
        UUID intro = UUID.randomUUID();
        UUID buyer1 = UUID.randomUUID();
        UUID buyer2 = UUID.randomUUID();
        Instant now = Instant.now();
        order(buyer1, "PAID", now, java, "Java", "10.00", "3.70");
        order(buyer2, "PAID", now, java, "Java", "10.00", "3.70");
        order(buyer1, "PAID", now, intro, "Intro", "0.00", "0.00");       // free: a student, not a sale
        order(buyer2, "CANCELLED", null, intro, "Intro", "5.00", "0.00");   // never counted
        order(UUID.randomUUID(), "PENDING_PAYMENT", null, java, "Java", "10.00", "0.00");

        Map<String, Object> summary = get("/api/v1/instructor/dashboard/summary", instructor).json();
        assertThat(summary.get("totalStudents")).isEqualTo(2);
        assertThat(summary.get("totalSales")).isEqualTo(2);
        assertThat(summary.get("totalRevenue")).isEqualTo(20.0);
        assertThat(summary.get("totalEarnings")).isEqualTo(7.4);

        String courses = get("/api/v1/instructor/dashboard/courses", instructor).body();
        assertThat(courses).contains("\"Java\"", "\"Intro\"");
        assertThat(courses.indexOf("Java")).isLessThan(courses.indexOf("Intro")); // best earner first
    }

    @Test
    void salesOverTimeHasOneEntryPerDay() {
        order(UUID.randomUUID(), "PAID", Instant.now(), UUID.randomUUID(), "Today", "10.00", "3.70");
        order(UUID.randomUUID(), "PAID", Instant.now().minusSeconds(40L * 86400), UUID.randomUUID(), "Old", "10.00", "3.70");

        Reply reply = get("/api/v1/instructor/dashboard/sales-over-time?days=30", instructor);
        assertThat(reply.status()).isEqualTo(200);
        assertThat(reply.body()).contains(LocalDate.now(ZoneOffset.UTC).toString());
        // 30 days, and the sale from 40 days ago is outside.
        assertThat(reply.body().split("\"date\"").length - 1).isEqualTo(30);
        assertThat(reply.body()).doesNotContain(LocalDate.now(ZoneOffset.UTC).minusDays(40).toString());
        assertThat(get("/api/v1/instructor/dashboard/sales-over-time?days=9999", instructor).body().split("\"date\"").length - 1).isEqualTo(365);
    }

    @Test
    void onlyInstructorsCanSeeIt() {
        assertThat(get("/api/v1/instructor/dashboard/summary", learner).status()).isEqualTo(403);
        assertThat(get("/api/v1/instructor/dashboard/summary", null).status()).isEqualTo(401);
    }
}
