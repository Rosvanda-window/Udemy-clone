package com.elearning.common.event;

/** Exchange name and routing keys from the events table in docs/phase1-scope.md. */
public final class EventRoutingKeys {

    public static final String EXCHANGE = "elearning.events";

    public static final String USER_REGISTERED = "user.registered";
    public static final String USER_PROFILE_UPDATED = "user.profile-updated";
    public static final String INSTRUCTOR_APPROVED = "instructor.approved";
    public static final String COURSE_APPROVED = "course.approved";
    public static final String PAYMENT_COMPLETED = "payment.completed";
    public static final String PAYMENT_EXPIRED = "payment.expired";
    public static final String ORDER_PAID = "order.paid";
    public static final String ORDER_CANCELLED = "order.cancelled";
    public static final String ENROLLMENT_CREATED = "enrollment.created";
    public static final String COURSE_COMPLETED = "course.completed";
    public static final String REVIEW_CREATED = "review.created";
    public static final String REVIEW_UPDATED = "review.updated";

    private EventRoutingKeys() {
    }
}
