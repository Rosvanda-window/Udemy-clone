package com.elearning.order.order;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One course in an order. Title and price are saved at checkout and never change. */
@Entity
@Table(name = "order_items")
public class OrderItem {

    @Id
    private UUID id;

    @Column(name = "course_id", nullable = false, updatable = false)
    private UUID courseId;

    @Column(name = "course_title", nullable = false, updatable = false)
    private String courseTitle;

    @Column(name = "instructor_id", nullable = false, updatable = false)
    private UUID instructorId;

    @Column(nullable = false, updatable = false)
    private BigDecimal price;

    @Column(name = "instructor_earning", nullable = false)
    private BigDecimal instructorEarning = BigDecimal.ZERO;

    protected OrderItem() {
    }

    static OrderItem of(UUID courseId, String courseTitle, UUID instructorId, BigDecimal price) {
        OrderItem item = new OrderItem();
        item.id = UUID.randomUUID();
        item.courseId = courseId;
        item.courseTitle = courseTitle;
        item.instructorId = instructorId;
        item.price = price;
        return item;
    }

    void applyShare(int percent) {
        this.instructorEarning = EarningCalculator.earning(price, percent);
    }

    public UUID getId() {
        return id;
    }

    public UUID getCourseId() {
        return courseId;
    }

    public String getCourseTitle() {
        return courseTitle;
    }

    public UUID getInstructorId() {
        return instructorId;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public BigDecimal getInstructorEarning() {
        return instructorEarning;
    }
}
