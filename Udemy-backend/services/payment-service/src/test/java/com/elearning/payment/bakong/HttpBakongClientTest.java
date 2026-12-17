package com.elearning.payment.bakong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** HttpBakongClient against a tiny fake Bakong server (no Docker, no network). */
class HttpBakongClientTest {

    private HttpServer server;
    private final List<String> requests = new CopyOnWriteArrayList<>();
    private int bulkStatus = 200;
    private String bulkBody = "{\"responseCode\":0,\"data\":[]}";
    private String detailBody = "{\"responseCode\":1,\"data\":null}";

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        server.createContext("/v1/check_transaction_by_md5_list", exchange -> {
            requests.add("bulk auth=" + exchange.getRequestHeaders().getFirst("Authorization")
                    + " body=" + new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            reply(exchange, bulkStatus, bulkBody);
        });
        server.createContext("/v1/check_transaction_by_md5", exchange -> {
            requests.add("detail body=" + new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            reply(exchange, 200, detailBody);
        });
        server.start();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    private static void reply(com.sun.net.httpserver.HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    private HttpBakongClient client(String token) {
        return new HttpBakongClient("http://localhost:" + server.getAddress().getPort(), token, 2);
    }

    @Test
    void sendsTheTokenAndTheMd5List() {
        client("secret-token").findPaid(List.of("aaa", "bbb"));
        assertThat(requests).hasSize(1);
        assertThat(requests.get(0)).contains("auth=Bearer secret-token").contains("[\"aaa\",\"bbb\"]");
    }

    @Test
    void fullBulkAnswerGivesAmountAndHash() {
        bulkBody = "{\"responseCode\":0,\"data\":[{\"md5\":\"aaa\",\"hash\":\"h1\",\"amount\":10.5,\"currency\":\"USD\",\"acknowledgedDateMs\":1700000000000}]}";
        Map<String, BakongClient.PaidTransaction> paid = client("t").findPaid(List.of("aaa", "bbb"));
        assertThat(paid).containsOnlyKeys("aaa");
        assertThat(paid.get("aaa").amount()).isEqualByComparingTo("10.5");
        assertThat(paid.get("aaa").hash()).isEqualTo("h1");
        assertThat(paid.get("aaa").paidAt().toEpochMilli()).isEqualTo(1700000000000L);
        assertThat(requests).hasSize(1);
    }

    @Test
    void shortBulkAnswerAsksForDetails() {
        bulkBody = "{\"responseCode\":0,\"data\":[{\"md5\":\"aaa\",\"status\":\"SUCCESS\"}]}";
        detailBody = "{\"responseCode\":0,\"data\":{\"hash\":\"h2\",\"amount\":3,\"currency\":\"USD\"}}";
        Map<String, BakongClient.PaidTransaction> paid = client("t").findPaid(List.of("aaa"));
        assertThat(paid.get("aaa").hash()).isEqualTo("h2");
        assertThat(paid.get("aaa").amount()).isEqualByComparingTo("3");
        assertThat(requests).hasSize(2);
    }

    @Test
    void notPaidYetGivesNothing() {
        assertThat(client("t").findPaid(List.of("aaa"))).isEmpty();
        bulkBody = "{\"responseCode\":0,\"data\":[{\"md5\":\"aaa\",\"status\":\"PENDING\"}]}";
        assertThat(client("t").findPaid(List.of("aaa"))).isEmpty();
    }

    @Test
    void nestedBulkAnswerNeedsNoSecondCall() {
        bulkBody = "{\"responseCode\":0,\"data\":[{\"md5\":\"aaa\",\"status\":\"SUCCESS\",\"data\":{\"hash\":\"h3\",\"amount\":0.01,\"currency\":\"USD\",\"acknowledgedDateMs\":1700000000000}}]}";
        Map<String, BakongClient.PaidTransaction> paid = client("t").findPaid(List.of("aaa"));
        assertThat(paid.get("aaa").hash()).isEqualTo("h3");
        assertThat(paid.get("aaa").amount()).isEqualByComparingTo("0.01");
        assertThat(requests).hasSize(1);
    }

    @Test
    void whenTheListEndpointIsForbiddenItAsksOnePaymentAtATime() {
        bulkStatus = 403;
        bulkBody = "<html>403 Forbidden</html>";
        detailBody = "{\"responseCode\":0,\"data\":{\"hash\":\"h4\",\"amount\":0.01,\"currency\":\"USD\"}}";
        HttpBakongClient client = client("t");
        assertThat(client.findPaid(List.of("aaa", "bbb"))).containsOnlyKeys("aaa", "bbb");
        // First call: the list (refused), then one call per payment. The next call skips the list.
        assertThat(requests).hasSize(3);
        client.findPaid(List.of("aaa"));
        assertThat(requests).hasSize(4);
    }

    @Test
    void unauthorizedIsReportedAsUnavailable() {
        bulkStatus = 401;
        bulkBody = "{}";
        assertThatThrownBy(() -> client("bad").findPaid(List.of("aaa"))).isInstanceOf(BakongUnavailableException.class);
    }

    @Test
    void serverErrorIsReportedAsUnavailable() {
        bulkStatus = 500;
        bulkBody = "{}";
        assertThatThrownBy(() -> client("t").findPaid(List.of("aaa"))).isInstanceOf(BakongUnavailableException.class);
    }

    @Test
    void withoutATokenNothingIsSent() {
        assertThat(client("").findPaid(List.of("aaa"))).isEmpty();
        assertThat(client("replace-me").findPaid(List.of("aaa"))).isEmpty();
        assertThat(requests).isEmpty();
    }
}
