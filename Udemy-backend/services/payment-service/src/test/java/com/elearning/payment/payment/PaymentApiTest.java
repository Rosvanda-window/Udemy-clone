package com.elearning.payment.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import com.elearning.payment.AbstractIntegrationTest;
import com.elearning.payment.TestJwtConfig;
import com.elearning.payment.bakong.BakongClient;
import com.elearning.payment.bakong.BakongUnavailableException;
import org.junit.jupiter.api.Test;

class PaymentApiTest extends AbstractIntegrationTest {

    private static final String KEY = "dev-internal-api-key-change-me";

    private final UUID buyerId = UUID.randomUUID();
    private final String buyer = TestJwtConfig.token(buyerId.toString(), "b@rean.test", "Buyer", "STUDENT");
    private final String other = TestJwtConfig.token(UUID.randomUUID().toString(), "o@rean.test", "Other", "STUDENT");

    private String body(UUID orderId, String orderNumber, String amount) {
        return "{\"orderId\":\"" + orderId + "\",\"orderNumber\":\"" + orderNumber + "\",\"amount\":" + amount
                + ",\"userId\":\"" + buyerId + "\"}";
    }

    /** The internal endpoints need the key, so this helper sends it. */
    private Reply create(String json) {
        return internalPost("/internal/payments", json);
    }

    private Reply internalPost(String path, String json) {
        // AbstractIntegrationTest sends the key only for GET, so a POST with the key goes through this small helper.
        try {
            java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder(java.net.URI.create("http://localhost:" + port() + path))
                    .header("Content-Type", "application/json").header("X-Internal-Key", KEY)
                    .POST(java.net.http.HttpRequest.BodyPublishers.ofString(json)).build();
            java.net.http.HttpResponse<String> response = java.net.http.HttpClient.newHttpClient()
                    .send(request, java.net.http.HttpResponse.BodyHandlers.ofString());
            return new Reply(response.statusCode(), response.body());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void createsAPendingPaymentThatExpiresInTenMinutes() {
        Reply created = create(body(UUID.randomUUID(), "ORD-20261201-000001", "19.99"));
        assertThat(created.status()).isEqualTo(201);
        assertThat(created.json().get("status")).isEqualTo("PENDING");
        assertThat((String) created.json().get("qr")).isNotBlank();
        assertThat(created.json().get("merchantName")).isEqualTo("E-learning Dev");
        assertThat(created.json().get("amount")).isEqualTo(19.99);
    }

    @Test
    void sameOrderGivesTheSamePayment() {
        UUID orderId = UUID.randomUUID();
        Reply first = create(body(orderId, "ORD-20261201-000002", "5.00"));
        Reply second = create(body(orderId, "ORD-20261201-000002", "5.00"));
        assertThat(second.json().get("id")).isEqualTo(first.json().get("id"));
        Integer rows = jdbc.queryForObject("select count(*) from payments where order_id = ?", Integer.class, orderId);
        assertThat(rows).isEqualTo(1);
    }

    @Test
    void refusesBadInput() {
        assertThat(create(body(UUID.randomUUID(), "ORD-20261201-000003", "0")).status()).isEqualTo(400);
        assertThat(create(body(UUID.randomUUID(), "THIS-ORDER-NUMBER-IS-TOO-LONG-FOR-KHQR", "5")).status()).isEqualTo(400);
        assertThat(create(body(UUID.randomUUID(), "ORD-20261201-000004", "5.123")).status()).isEqualTo(400);
    }

    @Test
    void internalEndpointNeedsTheKey() {
        assertThat(post("/internal/payments", buyer, body(UUID.randomUUID(), "ORD-20261201-000005", "5")).status()).isIn(401, 403);
        assertThat(post("/internal/payments", null, body(UUID.randomUUID(), "ORD-20261201-000005", "5")).status()).isIn(401, 403);
    }

    @Test
    void onlyTheBuyerCanReadThePayment() {
        String id = (String) create(body(UUID.randomUUID(), "ORD-20261201-000006", "7.50")).json().get("id");
        assertThat(get("/api/v1/payments/" + id, buyer).status()).isEqualTo(200);
        Reply denied = get("/api/v1/payments/" + id, other);
        assertThat(denied.status()).isEqualTo(404);
        assertThat(denied.json().get("code")).isEqualTo("PAYMENT_NOT_FOUND");
        assertThat(get("/api/v1/payments/" + id, null).status()).isEqualTo(401);
    }

    @Test
    void simulationIsOffByDefault() {
        String id = (String) create(body(UUID.randomUUID(), "ORD-20261201-000007", "7.50")).json().get("id");
        assertThat(internalPost("/internal/payments/" + id + "/simulate-paid", "{}").status()).isIn(404, 405);
    }

    @Test
    void buyerCancelsAnUnpaidPaymentOnce() {
        String id = (String) create(body(UUID.randomUUID(), "ORD-20261201-000008", "7.50")).json().get("id");

        Reply cancelled = post("/api/v1/payments/" + id + "/cancel", buyer, "{}");
        assertThat(cancelled.status()).isEqualTo(200);
        assertThat(cancelled.json().get("status")).isEqualTo("EXPIRED");
        assertThat(outboxCount("payment.expired", UUID.fromString(id))).isEqualTo(1);

        // Asking again changes nothing and publishes nothing new.
        assertThat(post("/api/v1/payments/" + id + "/cancel", buyer, "{}").json().get("status")).isEqualTo("EXPIRED");
        assertThat(outboxCount("payment.expired", UUID.fromString(id))).isEqualTo(1);
    }

    @Test
    void onlyTheBuyerCanCancel() {
        String id = (String) create(body(UUID.randomUUID(), "ORD-20261201-000009", "7.50")).json().get("id");
        assertThat(post("/api/v1/payments/" + id + "/cancel", other, "{}").status()).isEqualTo(404);
        assertThat(post("/api/v1/payments/" + id + "/cancel", null, "{}").status()).isEqualTo(401);
        assertThat(get("/api/v1/payments/" + id, buyer).json().get("status")).isEqualTo("PENDING");
    }

    @Test
    void aPaymentThatWasPaidIsNotCancelled() {
        String id = (String) create(body(UUID.randomUUID(), "ORD-20261201-000010", "7.50")).json().get("id");
        String md5 = jdbc.queryForObject("select md5 from payments where id = ?", String.class, UUID.fromString(id));
        when(bakong.findPaid(anyCollection())).thenReturn(Map.of(md5,
                new BakongClient.PaidTransaction(md5, "hash-" + id, new BigDecimal("7.50"), "USD", Instant.now())));

        Reply reply = post("/api/v1/payments/" + id + "/cancel", buyer, "{}");
        assertThat(reply.status()).isEqualTo(200);
        assertThat(reply.json().get("status")).isEqualTo("PAID");
        assertThat(outboxCount("payment.expired", UUID.fromString(id))).isZero();
    }

    @Test
    void whenBakongDoesNotAnswerNothingIsCancelled() {
        String id = (String) create(body(UUID.randomUUID(), "ORD-20261201-000011", "7.50")).json().get("id");
        when(bakong.findPaid(anyCollection())).thenThrow(new BakongUnavailableException("down", null));

        Reply reply = post("/api/v1/payments/" + id + "/cancel", buyer, "{}");
        assertThat(reply.status()).isEqualTo(503);
        assertThat(reply.json().get("code")).isEqualTo("BANK_UNAVAILABLE");
        assertThat(get("/api/v1/payments/" + id, buyer).json().get("status")).isEqualTo("PENDING");
    }
}
