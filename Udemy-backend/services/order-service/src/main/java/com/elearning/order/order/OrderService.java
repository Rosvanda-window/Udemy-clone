package com.elearning.order.order;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.elearning.common.error.ApiException;
import com.elearning.common.event.OrderPaidEvent;
import com.elearning.common.outbox.OutboxWriter;
import com.elearning.common.web.PageResponse;
import com.elearning.order.cart.CartItem;
import com.elearning.order.cart.CartRepository;
import com.elearning.order.client.CourseServiceClient;
import com.elearning.order.client.LearningServiceClient;
import com.elearning.order.client.PaymentServiceClient;
import com.elearning.order.wishlist.WishlistRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Checkout and free enrollment. The remote calls (course, learning, payment) are done outside of the database
 * transaction, so a slow service never holds a database connection open.
 */
@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final int MAX_PAGE_SIZE = 50;

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final WishlistRepository wishlistRepository;
    private final CourseServiceClient courseClient;
    private final LearningServiceClient learningClient;
    private final PaymentServiceClient paymentClient;
    private final OutboxWriter outboxWriter;
    private final OrderNumbers orderNumbers;
    private final TransactionTemplate transactions;
    private final int sharePercent;

    OrderService(OrderRepository orderRepository,
                 CartRepository cartRepository,
                 WishlistRepository wishlistRepository,
                 CourseServiceClient courseClient,
                 LearningServiceClient learningClient,
                 PaymentServiceClient paymentClient,
                 OutboxWriter outboxWriter,
                 OrderNumbers orderNumbers,
                 PlatformTransactionManager transactionManager,
                 @Value("${order.instructor-share-percent:37}") int sharePercent) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.wishlistRepository = wishlistRepository;
        this.courseClient = courseClient;
        this.learningClient = learningClient;
        this.paymentClient = paymentClient;
        this.outboxWriter = outboxWriter;
        this.orderNumbers = orderNumbers;
        this.transactions = new TransactionTemplate(transactionManager);
        this.sharePercent = sharePercent;
    }

    // ---------------- checkout ----------------

    public CheckoutResponse checkout(Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        List<CartItem> cart = cartRepository.findByUserIdOrderByCreatedAtAsc(userId);
        if (cart.isEmpty()) {
            throw ApiException.badRequest("CART_EMPTY", "Your cart is empty.");
        }
        List<UUID> courseIds = cart.stream().map(CartItem::getCourseId).toList();
        Map<UUID, CourseServiceClient.CourseInfo> courses = courseClient.courses(courseIds).stream()
                .collect(Collectors.toMap(CourseServiceClient.CourseInfo::id, Function.identity()));

        List<Order.Line> lines = new java.util.ArrayList<>();
        for (UUID courseId : courseIds) {
            CourseServiceClient.CourseInfo course = courses.get(courseId);
            if (course == null || !course.isPublished() || course.isFree()) {
                String title = course == null ? "A course in your cart" : course.title();
                throw ApiException.conflict("COURSE_NOT_AVAILABLE", title + " is not available to buy. Remove it from your cart.");
            }
            if (userId.equals(course.instructorId())) {
                throw ApiException.conflict("OWN_COURSE", "You cannot buy your own course. Remove it from your cart.");
            }
            if (learningClient.isEnrolled(userId, courseId)) {
                throw ApiException.conflict("ALREADY_ENROLLED", "You already own " + course.title() + ". Remove it from your cart.");
            }
            lines.add(new Order.Line(courseId, course.title(), course.instructorId(), course.price()));
        }

        // One open payment at a time. The same cart gives back the same payment page.
        Order open = orderRepository.findFirstByUserIdAndStatusOrderByCreatedAtDesc(userId, OrderStatus.PENDING_PAYMENT).orElse(null);
        if (open != null) {
            return resumeOpenOrder(open, Set.copyOf(courseIds));
        }

        Order order = transactions.execute(status -> orderRepository.save(Order.pending(
                orderNumbers.next(), userId, email(jwt), name(jwt), lines)));
        if (order == null) {
            throw new IllegalStateException("The order was not saved");
        }

        PaymentServiceClient.PaymentInfo payment;
        try {
            payment = paymentClient.create(order.getId(), order.getOrderNumber(), order.getTotal(), userId);
        } catch (RuntimeException e) {
            log.warn("payment-service could not open a payment for order {}: {}", order.getOrderNumber(), e.getMessage());
            cancelQuietly(order.getId());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "PAYMENT_UNAVAILABLE",
                    "Payment is not available right now. Please try again in a moment.");
        }
        transactions.executeWithoutResult(status -> orderRepository.findById(order.getId())
                .ifPresent(saved -> saved.attachPayment(payment.id())));
        return new CheckoutResponse(read(order.getId()), payment);
    }

    private CheckoutResponse resumeOpenOrder(Order open, Set<UUID> cartCourseIds) {
        OrderResponse openResponse = read(open.getId());
        Set<UUID> openCourseIds = openResponse.items().stream().map(OrderResponse.Item::courseId).collect(Collectors.toSet());
        if (!openCourseIds.equals(cartCourseIds) || openResponse.paymentId() == null) {
            throw ApiException.conflict("PENDING_ORDER_EXISTS",
                    "You have an order waiting for payment (" + openResponse.orderNumber() + "). Pay it, or wait until it expires.");
        }
        try {
            return new CheckoutResponse(openResponse, paymentClient.get(openResponse.paymentId()));
        } catch (RuntimeException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "PAYMENT_UNAVAILABLE",
                    "Payment is not available right now. Please try again in a moment.");
        }
    }

    /** If this fails too, the order stays PENDING_PAYMENT and is never paid. It is harmless. */
    private void cancelQuietly(UUID orderId) {
        try {
            transactions.executeWithoutResult(status -> orderRepository.findById(orderId).ifPresent(Order::cancel));
        } catch (RuntimeException e) {
            log.error("Could not cancel order {}", orderId, e);
        }
    }

    // ---------------- free courses ----------------

    /** "Enroll now": a PAID order with total 0 and no payment. order.paid makes learning-service enroll the learner. */
    public OrderResponse enrollFree(Jwt jwt, UUID courseId) {
        UUID userId = UUID.fromString(jwt.getSubject());
        CourseServiceClient.CourseInfo course = courseClient.course(courseId)
                .orElseThrow(() -> ApiException.notFound("COURSE_NOT_FOUND", "We could not find this course."));
        if (!course.isPublished()) {
            throw ApiException.conflict("COURSE_NOT_AVAILABLE", "This course is not available.");
        }
        if (!course.isFree()) {
            throw ApiException.badRequest("COURSE_NOT_FREE", "This course is not free. Add it to your cart.");
        }
        if (userId.equals(course.instructorId())) {
            throw ApiException.conflict("OWN_COURSE", "You cannot enroll in your own course.");
        }
        if (learningClient.isEnrolled(userId, courseId)) {
            throw ApiException.conflict("ALREADY_ENROLLED", "You already own this course.");
        }
        Order.Line line = new Order.Line(course.id(), course.title(), course.instructorId(), BigDecimal.ZERO);
        UUID orderId = transactions.execute(status -> {
            Order order = orderRepository.save(Order.freeEnrollment(orderNumbers.next(), userId, email(jwt), name(jwt), line, sharePercent));
            outboxWriter.write(paidEvent(order));
            wishlistRepository.removeAll(userId, List.of(courseId));
            return order.getId();
        });
        return read(orderId);
    }

    // ---------------- history ----------------

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> history(UUID userId, int page, int size) {
        return PageResponse.from(orderRepository.findByUserId(userId, pageable(page, size)), OrderResponse::from);
    }

    @Transactional(readOnly = true)
    public OrderResponse get(UUID userId, UUID orderId) {
        return orderRepository.findById(orderId)
                .filter(order -> order.getUserId().equals(userId))
                .map(OrderResponse::from)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "We could not find this order."));
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> adminList(OrderStatus status, int page, int size) {
        return PageResponse.from(status == null
                ? orderRepository.findAll(pageable(page, size))
                : orderRepository.findByStatus(status, pageable(page, size)), OrderResponse::from);
    }

    @Transactional(readOnly = true)
    public OrderResponse adminGet(UUID orderId) {
        return orderRepository.findById(orderId).map(OrderResponse::from)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "We could not find this order."));
    }

    // ---------------- helpers ----------------

    static OrderPaidEvent paidEvent(Order order) {
        return OrderPaidEvent.of(order.getId(), order.getOrderNumber(), order.getUserId(), order.getBuyerEmail(),
                order.getBuyerName(), order.getTotal(),
                order.getItems().stream()
                        .map(item -> new OrderPaidEvent.Item(item.getCourseId(), item.getCourseTitle(), item.getInstructorId(), item.getPrice()))
                        .toList());
    }

    private OrderResponse read(UUID orderId) {
        OrderResponse response = transactions.execute(status ->
                orderRepository.findById(orderId).map(OrderResponse::from).orElse(null));
        if (response == null) {
            throw ApiException.notFound("ORDER_NOT_FOUND", "We could not find this order.");
        }
        return response;
    }

    private static PageRequest pageable(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    static String email(Jwt jwt) {
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            throw ApiException.badRequest("EMAIL_MISSING", "Your account has no email address.");
        }
        return email;
    }

    static String name(Jwt jwt) {
        String name = jwt.getClaimAsString("name");
        return name == null || name.isBlank() ? "Learner" : name.trim();
    }
}
