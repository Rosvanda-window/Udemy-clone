package com.elearning.order.dashboard;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Numbers for one instructor. Only PAID orders count. A free enrollment is a student but not a sale.
 * Earnings are the amounts saved when each order was paid, so a later change of the percent changes nothing.
 */
@Service
public class DashboardService {

    public record Summary(long totalStudents, long totalSales, BigDecimal totalRevenue, BigDecimal totalEarnings) {
    }

    public record CourseSales(UUID courseId, String title, long students, long sales, BigDecimal revenue, BigDecimal earnings) {
    }

    public record DailySales(LocalDate date, long sales, BigDecimal revenue, BigDecimal earnings) {
    }

    private static final int MAX_DAYS = 365;

    private final JdbcTemplate jdbc;

    DashboardService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Summary summary(UUID instructorId) {
        return jdbc.queryForObject("""
                select count(distinct o.user_id),
                       count(*) filter (where i.price > 0),
                       coalesce(sum(i.price), 0),
                       coalesce(sum(i.instructor_earning), 0)
                from order_items i join orders o on o.id = i.order_id
                where i.instructor_id = ? and o.status = 'PAID'
                """,
                (rs, row) -> new Summary(rs.getLong(1), rs.getLong(2), rs.getBigDecimal(3), rs.getBigDecimal(4)),
                instructorId);
    }

    /** The best earning course first. */
    public List<CourseSales> perCourse(UUID instructorId) {
        return jdbc.query("""
                select i.course_id, max(i.course_title),
                       count(distinct o.user_id),
                       count(*) filter (where i.price > 0),
                       coalesce(sum(i.price), 0),
                       coalesce(sum(i.instructor_earning), 0)
                from order_items i join orders o on o.id = i.order_id
                where i.instructor_id = ? and o.status = 'PAID'
                group by i.course_id
                order by sum(i.instructor_earning) desc, max(i.course_title)
                """,
                (rs, row) -> new CourseSales(rs.getObject(1, UUID.class), rs.getString(2), rs.getLong(3), rs.getLong(4),
                        rs.getBigDecimal(5), rs.getBigDecimal(6)),
                instructorId);
    }

    /** One entry per day for the last {@code days} days (days with no sale have zeros), oldest first, in UTC. */
    public List<DailySales> overTime(UUID instructorId, int days) {
        int span = Math.min(Math.max(days, 1), MAX_DAYS);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate first = today.minusDays(span - 1L);
        Instant from = first.atStartOfDay().toInstant(ZoneOffset.UTC);

        Map<LocalDate, DailySales> found = new HashMap<>();
        jdbc.query("""
                select (o.paid_at at time zone 'UTC')::date,
                       count(*) filter (where i.price > 0),
                       coalesce(sum(i.price), 0),
                       coalesce(sum(i.instructor_earning), 0)
                from order_items i join orders o on o.id = i.order_id
                where i.instructor_id = ? and o.status = 'PAID' and o.paid_at >= ?
                group by 1
                """,
                rs -> {
                    LocalDate day = rs.getObject(1, LocalDate.class);
                    found.put(day, new DailySales(day, rs.getLong(2), rs.getBigDecimal(3), rs.getBigDecimal(4)));
                },
                instructorId, Timestamp.from(from));

        List<DailySales> result = new ArrayList<>();
        for (int i = 0; i < span; i++) {
            LocalDate day = first.plus(i, ChronoUnit.DAYS);
            result.add(found.getOrDefault(day, new DailySales(day, 0, BigDecimal.ZERO.setScale(2), BigDecimal.ZERO.setScale(2))));
        }
        return result;
    }
}
