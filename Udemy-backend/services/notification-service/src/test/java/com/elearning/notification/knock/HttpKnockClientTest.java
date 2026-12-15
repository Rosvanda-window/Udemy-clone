package com.elearning.notification.knock;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** HttpKnockClient against a tiny fake Knock server (no Docker, no network). */
class HttpKnockClientTest {

    private HttpServer server;
    private final List<String> requests = new CopyOnWriteArrayList<>();
    private final AtomicInteger calls = new AtomicInteger();
    private volatile int failFirst = 0;
    private volatile int failStatus = 500;

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        server.createContext("/v1/workflows/", exchange -> {
            requests.add(exchange.getRequestURI().getPath() + " auth=" + exchange.getRequestHeaders().getFirst("Authorization")
                    + " body=" + new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            int status = calls.incrementAndGet() <= failFirst ? failStatus : 200;
            byte[] body = "{\"workflow_run_id\":\"run_1\"}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    private HttpKnockClient client(String key, int attempts) {
        return new HttpKnockClient("http://localhost:" + server.getAddress().getPort(), key, 2, attempts, 10);
    }

    @Test
    void sendsTheWorkflowTheKeyAndThePerson() {
        client("sk_test_1", 3).trigger("order-paid", new KnockClient.Recipient("u1", "dara@rean.test", "Sok Dara"), Map.of("total", "10.00"));
        assertThat(requests).hasSize(1);
        String request = requests.get(0);
        assertThat(request).startsWith("/v1/workflows/order-paid/trigger").contains("auth=Bearer sk_test_1")
                .contains("\"id\":\"u1\"").contains("\"email\":\"dara@rean.test\"").contains("\"total\":\"10.00\"");
    }

    @Test
    void idOnlyRecipientHasNoEmailField() {
        client("sk_test_1", 3).trigger("course-approved", KnockClient.Recipient.idOnly("u2"), Map.of("courseTitle", "Java"));
        assertThat(requests.get(0)).contains("\"id\":\"u2\"").doesNotContain("email").doesNotContain("\"name\"");
    }

    @Test
    void triesAgainAfterAServerError() {
        failFirst = 2;
        client("sk_test_1", 3).trigger("user-registered", KnockClient.Recipient.idOnly("u3"), Map.of());
        assertThat(requests).hasSize(3);
    }

    @Test
    void givesUpAfterTheLastAttempt() {
        failFirst = 99;
        assertThatThrownBy(() -> client("sk_test_1", 3).trigger("user-registered", KnockClient.Recipient.idOnly("u4"), Map.of()))
                .isInstanceOf(KnockException.class);
        assertThat(requests).hasSize(3);
    }

    @Test
    void aMistakeInOurCallIsNotRepeated() {
        failFirst = 99;
        failStatus = 401;
        assertThatThrownBy(() -> client("sk_wrong", 3).trigger("user-registered", KnockClient.Recipient.idOnly("u5"), Map.of()))
                .isInstanceOf(KnockException.class);
        assertThat(requests).hasSize(1);
    }

    @Test
    void withoutAKeyNothingIsSent() {
        client("", 3).trigger("user-registered", KnockClient.Recipient.idOnly("u6"), Map.of());
        client("replace-me", 3).trigger("user-registered", KnockClient.Recipient.idOnly("u6"), Map.of());
        assertThat(requests).isEmpty();
    }
}
