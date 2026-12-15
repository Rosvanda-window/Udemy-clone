package com.elearning.order.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.elearning.common.event.EventRoutingKeys;
import com.elearning.common.event.PaymentCompletedEvent;
import com.elearning.common.event.PaymentExpiredEvent;
import com.elearning.order.AbstractIntegrationTest;
import com.elearning.order.TestJwtConfig;
import com.elearning.order.client.CourseServiceClient;
import com.elearning.order.client.PaymentServiceClient;
import com.elearning.order.events.PaymentEventListener;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.json.JsonMapper;

/** Wishlist, cart, checkout, payment results and free enrollment as one story. */
class CommerceFlowApiTest extends AbstractIntegrationTest {

    @Autowired
    PaymentEventListener listener;

    @Autowired
    JsonMapper jsonMapper;

    private final UUID userId = UUID.randomUUID();
    private final UUID instructorId = UUID.randomUUID();
    private final String learner = TestJwtConfig.token(userId.toString(), "learner@rean.test", "Sok Dara", "STUDENT");
    private final String admin = TestJwtConfig.token(UUID.randomUUID().toString(), "admin@rean.test", "Admin", "ADMIN");
    private final String instructor = TestJwtConfig.token(instructorId.toString(), "teacher@rean.test", "Teacher", "INSTRUCTOR");
    private final String stranger = TestJwtConfig.token(UUID.randomUUID().toString(), "x@rean.test", "Stranger", "STUDENT");

    private CourseServiceClient.CourseInfo paidA;
    private CourseServiceClient.CourseInfo paidB;
    private CourseServiceClient.CourseInfo free;
    private CourseServiceClient.CourseInfo draft;

    private CourseServiceClient.CourseInfo course(String title, String price, String status) {
        CourseServiceClient.CourseInfo info = new CourseServiceClient.CourseInfo(UUID.randomUUID(), title.toLowerCase().replace(' ', '-'),
                title, new BigDecimal(price), status, instructorId, "Teacher");
        when(courses.course(info.id())).thenReturn(java.util.Optional.of(info));
        return info;
    }

    @BeforeEach
    void setUp() {
        paidA = course("Java Basics", "19.99", "PUBLISHED");
        paidB = course("Spring Boot", "10.00", "PUBLISHED");
        free = course("Intro Course", "0.00", "PUBLISHED");
        draft = course("Secret Draft", "5.00", "DRAFT");
        when(courses.courses(anyCollection())).thenAnswer(invocation -> {
            java.util.Collection<UUID> ids = invocation.getArgument(0);
            return List.of(paidA, paidB, free, draft).stream().filter(c -> ids.contains(c.id())).toList();
        });
        when(learning.isEnrolled(any(), any())).thenReturn(false);
        when(payments.create(any(), any(), any(), any())).thenAnswer(invocation -> new PaymentServiceClient.PaymentInfo(
                UUID.randomUUID(), invocation.getArgument(0), invocation.getArgument(1), "PENDING", invocation.getArgument(2),
                "qr-text", "E-learning Dev", Instant.now().plusSeconds(600), null));
    }

    private Reply addToCart(CourseServiceClient.CourseInfo course, String token) {
        return put("/api/v1/cart/items/" + course.id(), token, null);
    }

    private void deliver(String routingKey, Object event) {
        Message message = MessageBuilder.withBody(jsonMapper.writeValueAsBytes(event))
                .setContentType("application/json")
                .setHeader("eventType", routingKey)
                .build();
        listener.on(message);
        listener.on(message); // delivering the same message twice must change nothing more
    }

    private Map<String, Object> checkout() {
        Reply reply = post("/api/v1/orders/checkout", learner, null);
        assertThat(reply.status()).as(reply.body()).isEqualTo(201);
        return reply.json();
    }

    @SuppressWarnings("unchecked")
    private String orderIdOf(Map<String, Object> checkout) {
        return (String) ((Map<String, Object>) checkout.get("order")).get("id");
    }

    // ---------------- cart rules ----------------

    @Test
    void cartRulesAreEnforced() {
        assertThat(addToCart(free, learner).status()).isEqualTo(400);
        assertThat(addToCart(draft, learner).status()).isEqualTo(409);
        assertThat(addToCart(paidA, instructor).json().get("code")).isEqualTo("OWN_COURSE");
        assertThat(put("/api/v1/cart/items/" + UUID.randomUUID(), learner, null).status()).isEqualTo(404);

        assertThat(addToCart(paidA, learner).status()).isEqualTo(204);
        Reply again = addToCart(paidA, learner);
        assertThat(again.status()).isEqualTo(409);
        assertThat(again.json().get("code")).isEqualTo("ALREADY_IN_CART");

        when(learning.isEnrolled(userId, paidB.id())).thenReturn(true);
        assertThat(addToCart(paidB, learner).json().get("code")).isEqualTo("ALREADY_ENROLLED");
    }

    @Test
    void cartShowsTotalAndAdminHasNoCart() {
        addToCart(paidA, learner);
        addToCart(paidB, learner);
        Reply cart = get("/api/v1/cart", learner);
        assertThat(cart.status()).isEqualTo(200);
        assertThat(cart.json().get("total")).isEqualTo(29.99);
        assertThat(((List<?>) cart.json().get("items"))).hasSize(2);

        assertThat(delete("/api/v1/cart/items/" + paidA.id(), learner).status()).isEqualTo(204);
        assertThat(get("/api/v1/cart", learner).json().get("total")).isEqualTo(10.0);

        assertThat(get("/api/v1/cart", admin).status()).isEqualTo(403);
        assertThat(get("/api/v1/cart", null).status()).isEqualTo(401);
    }

    @Test
    void addingToCartMovesItOffTheWishlist() {
        assertThat(put("/api/v1/wishlist/" + paidA.id(), learner, null).status()).isEqualTo(204);
        assertThat(put("/api/v1/wishlist/" + paidA.id(), learner, null).status()).isEqualTo(204); // twice is fine
        Reply list = get("/api/v1/wishlist", learner);
        assertThat(list.body()).contains("Java Basics");

        addToCart(paidA, learner);
        assertThat(get("/api/v1/wishlist", learner).body()).doesNotContain("Java Basics");
    }

    @Test
    void wishlistRefusesDraftsAndAdmins() {
        assertThat(put("/api/v1/wishlist/" + draft.id(), learner, null).status()).isEqualTo(409);
        assertThat(put("/api/v1/wishlist/" + paidA.id(), admin, null).status()).isEqualTo(403);
        put("/api/v1/wishlist/" + paidB.id(), learner, null);
        assertThat(delete("/api/v1/wishlist/" + paidB.id(), learner).status()).isEqualTo(204);
        assertThat(get("/api/v1/wishlist", learner).body()).doesNotContain("Spring Boot");
    }

    // ---------------- checkout and payment results ----------------

    @Test
    void emptyCartCannotCheckOut() {
        Reply reply = post("/api/v1/orders/checkout", learner, null);
        assertThat(reply.status()).isEqualTo(400);
        assertThat(reply.json().get("code")).isEqualTo("CART_EMPTY");
    }

    @Test
    @SuppressWarnings("unchecked")
    void checkoutSavesPricesAndOpensPayment() {
        addToCart(paidA, learner);
        addToCart(paidB, learner);
        Map<String, Object> result = checkout();
        Map<String, Object> order = (Map<String, Object>) result.get("order");
        assertThat(order.get("status")).isEqualTo("PENDING_PAYMENT");
        assertThat(order.get("total")).isEqualTo(29.99);
        assertThat((String) order.get("orderNumber")).matches("ORD-\\d{8}-\\d{6}");
        assertThat(((Map<String, Object>) result.get("payment")).get("qr")).isEqualTo("qr-text");
        assertThat(order.get("paymentId")).isNotNull();

        // The cart stays until the payment is done.
        assertThat(((List<?>) get("/api/v1/cart", learner).json().get("items"))).hasSize(2);
    }

    @Test
    @SuppressWarnings("unchecked")
    void sameCartGivesTheSamePaymentPage() {
        addToCart(paidA, learner);
        Map<String, Object> first = checkout();
        PaymentServiceClient.PaymentInfo info = new PaymentServiceClient.PaymentInfo(
                UUID.fromString((String) ((Map<String, Object>) first.get("payment")).get("id")), UUID.fromString(orderIdOf(first)),
                "n", "PENDING", new BigDecimal("19.99"), "qr-text", "E-learning Dev", Instant.now().plusSeconds(500), null);
        when(payments.get(info.id())).thenReturn(info);

        Map<String, Object> second = checkout();
        assertThat(orderIdOf(second)).isEqualTo(orderIdOf(first));

        // A different cart while an order is open is refused.
        addToCart(paidB, learner);
        Reply other = post("/api/v1/orders/checkout", learner, null);
        assertThat(other.status()).isEqualTo(409);
        assertThat(other.json().get("code")).isEqualTo("PENDING_ORDER_EXISTS");
    }

    @Test
    void paymentUnavailableCancelsTheOrder() {
        addToCart(paidA, learner);
        when(payments.create(any(), any(), any(), any())).thenThrow(new IllegalStateException("timeout"));
        Reply reply = post("/api/v1/orders/checkout", learner, null);
        assertThat(reply.status()).isEqualTo(503);
        assertThat(reply.json().get("code")).isEqualTo("PAYMENT_UNAVAILABLE");
        Integer open = jdbc.queryForObject("select count(*) from orders where user_id = ? and status = 'PENDING_PAYMENT'", Integer.class, userId);
        assertThat(open).isZero();
        Integer cancelled = jdbc.queryForObject("select count(*) from orders where user_id = ? and status = 'CANCELLED'", Integer.class, userId);
        assertThat(cancelled).isEqualTo(1);
    }

    @Test
    void checkoutRefusesCoursesThatAreGone() {
        addToCart(paidA, learner);
        when(courses.courses(anyCollection())).thenReturn(List.of(new CourseServiceClient.CourseInfo(paidA.id(), paidA.slug(),
                paidA.title(), paidA.price(), "UNPUBLISHED", instructorId, "Teacher")));
        Reply reply = post("/api/v1/orders/checkout", learner, null);
        assertThat(reply.status()).isEqualTo(409);
        assertThat(reply.json().get("code")).isEqualTo("COURSE_NOT_AVAILABLE");
    }

    @Test
    @SuppressWarnings("unchecked")
    void completedPaymentMarksPaidSavesEarningsClearsCartAndPublishes() {
        addToCart(paidA, learner);
        addToCart(paidB, learner);
        String orderId = orderIdOf(checkout());

        deliver(EventRoutingKeys.PAYMENT_COMPLETED,
                PaymentCompletedEvent.of(UUID.randomUUID(), UUID.fromString(orderId), new BigDecimal("29.99"), Instant.now(), "hash-1"));

        Reply order = get("/api/v1/orders/" + orderId, learner);
        assertThat(order.json().get("status")).isEqualTo("PAID");
        assertThat(order.json().get("paidAt")).isNotNull();
        assertThat(((List<?>) get("/api/v1/cart", learner).json().get("items"))).isEmpty();
        assertThat(outboxCount("order.paid", orderId)).isEqualTo(1);

        // 37% of each price, saved on the items: 19.99 -> 7.40 and 10.00 -> 3.70
        BigDecimal earnings = jdbc.queryForObject("select sum(instructor_earning) from order_items where order_id = ?",
                BigDecimal.class, UUID.fromString(orderId));
        assertThat(earnings).isEqualByComparingTo("11.10");
        Integer percent = jdbc.queryForObject("select instructor_share_percent from orders where id = ?", Integer.class, UUID.fromString(orderId));
        assertThat(percent).isEqualTo(37);
    }

    @Test
    void expiredPaymentCancelsTheOrderOnce() {
        addToCart(paidA, learner);
        String orderId = orderIdOf(checkout());

        deliver(EventRoutingKeys.PAYMENT_EXPIRED, PaymentExpiredEvent.of(UUID.randomUUID(), UUID.fromString(orderId)));

        assertThat(get("/api/v1/orders/" + orderId, learner).json().get("status")).isEqualTo("CANCELLED");
        assertThat(outboxCount("order.cancelled", orderId)).isEqualTo(1);
        // The cart is kept, so the learner can try again.
        assertThat(((List<?>) get("/api/v1/cart", learner).json().get("items"))).hasSize(1);
    }

    @Test
    void aPaidOrderIsNotCancelledByALateExpiry() {
        addToCart(paidA, learner);
        String orderId = orderIdOf(checkout());
        deliver(EventRoutingKeys.PAYMENT_COMPLETED,
                PaymentCompletedEvent.of(UUID.randomUUID(), UUID.fromString(orderId), new BigDecimal("19.99"), Instant.now(), "h"));
        deliver(EventRoutingKeys.PAYMENT_EXPIRED, PaymentExpiredEvent.of(UUID.randomUUID(), UUID.fromString(orderId)));
        assertThat(get("/api/v1/orders/" + orderId, learner).json().get("status")).isEqualTo("PAID");
        assertThat(outboxCount("order.cancelled", orderId)).isZero();
    }

    // ---------------- free courses ----------------

    @Test
    void enrollNowMakesAPaidOrderWithTotalZero() {
        Reply reply = post("/api/v1/orders/free", learner, "{\"courseId\":\"" + free.id() + "\"}");
        assertThat(reply.status()).isEqualTo(201);
        assertThat(reply.json().get("status")).isEqualTo("PAID");
        assertThat(reply.json().get("total")).isEqualTo(0.0);
        assertThat(outboxCount("order.paid", reply.json().get("id"))).isEqualTo(1);
        Object earning = jdbc.queryForObject("select instructor_earning from order_items where order_id = ?", BigDecimal.class,
                UUID.fromString((String) reply.json().get("id")));
        assertThat((BigDecimal) earning).isEqualByComparingTo("0.00");
    }

    @Test
    void enrollNowRules() {
        assertThat(post("/api/v1/orders/free", learner, "{\"courseId\":\"" + paidA.id() + "\"}").json().get("code")).isEqualTo("COURSE_NOT_FREE");
        assertThat(post("/api/v1/orders/free", instructor, "{\"courseId\":\"" + free.id() + "\"}").json().get("code")).isEqualTo("OWN_COURSE");
        assertThat(post("/api/v1/orders/free", admin, "{\"courseId\":\"" + free.id() + "\"}").status()).isEqualTo(403);
        assertThat(post("/api/v1/orders/free", learner, "{}").status()).isEqualTo(400);
        when(learning.isEnrolled(userId, free.id())).thenReturn(true);
        assertThat(post("/api/v1/orders/free", learner, "{\"courseId\":\"" + free.id() + "\"}").json().get("code")).isEqualTo("ALREADY_ENROLLED");
    }

    // ---------------- history and admin ----------------

    @Test
    void historyIsPrivateAndAdminSeesEverything() {
        Reply order = post("/api/v1/orders/free", learner, "{\"courseId\":\"" + free.id() + "\"}");
        String id = (String) order.json().get("id");

        assertThat(get("/api/v1/orders", learner).body()).contains(id);
        assertThat(get("/api/v1/orders/" + id, stranger).status()).isEqualTo(404);
        assertThat(get("/api/v1/orders", stranger).body()).doesNotContain(id);

        assertThat(get("/api/v1/admin/orders?status=PAID", admin).body()).contains(id);
        assertThat(get("/api/v1/admin/orders/" + id, admin).status()).isEqualTo(200);
        assertThat(get("/api/v1/admin/orders", learner).status()).isEqualTo(403);
    }
}
