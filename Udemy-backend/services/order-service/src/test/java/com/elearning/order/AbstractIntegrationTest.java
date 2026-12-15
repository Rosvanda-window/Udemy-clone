package com.elearning.order;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;
import java.util.UUID;

import com.elearning.order.client.CourseServiceClient;
import com.elearning.order.client.LearningServiceClient;
import com.elearning.order.client.PaymentServiceClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.rabbitmq.RabbitMQContainer;
import tools.jackson.databind.json.JsonMapper;

/**
 * Starts the whole service against a real Postgres and RabbitMQ (Testcontainers).
 * The containers start once and are shared by all test classes.
 * Keycloak is faked: tokens come from {@link TestJwtConfig}. The three clients of other services are mocks.
 */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "eureka.client.enabled=false")
@Import(TestJwtConfig.class)
public abstract class AbstractIntegrationTest {

    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:17.6");
    static final RabbitMQContainer RABBIT = new RabbitMQContainer("rabbitmq:4.1.1-management");

    static {
        POSTGRES.start();
        RABBIT.start();
    }

    @DynamicPropertySource
    static void containerProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.rabbitmq.host", RABBIT::getHost);
        registry.add("spring.rabbitmq.port", RABBIT::getAmqpPort);
        registry.add("spring.rabbitmq.username", () -> "guest");
        registry.add("spring.rabbitmq.password", () -> "guest");
    }

    private static final HttpClient HTTP = HttpClient.newHttpClient();
    private static final JsonMapper JSON = JsonMapper.builder().build();

    @MockitoBean
    protected CourseServiceClient courses;

    @MockitoBean
    protected LearningServiceClient learning;

    @MockitoBean
    protected PaymentServiceClient payments;

    @Autowired
    protected JdbcTemplate jdbc;

    @Value("${local.server.port}")
    private int port;

    protected int port() {
        return port;
    }

    protected record Reply(int status, String body) {
        /** The JSON body as a map. Numbers, texts and lists are plain Java values. */
        @SuppressWarnings("unchecked")
        public Map<String, Object> json() {
            return JSON.readValue(body, Map.class);
        }
    }

    protected Reply get(String path, String token) {
        return send("GET", path, token, null);
    }

    /** A call to /internal/** with the X-Internal-Key header. */
    protected Reply getInternal(String path, String key) {
        return send("GET", path, null, null, key);
    }

    protected Reply post(String path, String token, String jsonBody) {
        return send("POST", path, token, jsonBody);
    }

    protected Reply put(String path, String token, String jsonBody) {
        return send("PUT", path, token, jsonBody);
    }

    protected Reply delete(String path, String token) {
        return send("DELETE", path, token, null);
    }

    private Reply send(String method, String path, String token, String jsonBody) {
        return send(method, path, token, jsonBody, null);
    }

    private Reply send(String method, String path, String token, String jsonBody, String internalKey) {
        try {
            HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                    .header("Content-Type", "application/json");
            if (token != null) {
                request.header("Authorization", "Bearer " + token);
            }
            if (internalKey != null) {
                request.header("X-Internal-Key", internalKey);
            }
            request.method(method, jsonBody == null
                    ? HttpRequest.BodyPublishers.noBody()
                    : HttpRequest.BodyPublishers.ofString(jsonBody));
            HttpResponse<String> response = HTTP.send(request.build(), HttpResponse.BodyHandlers.ofString());
            return new Reply(response.statusCode(), response.body());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** How many events of this type mention this id in the outbox. */
    protected int outboxCount(String routingKey, Object id) {
        Integer count = jdbc.queryForObject(
                "select count(*) from outbox_events where routing_key = ? and payload like ?",
                Integer.class, routingKey, "%" + id + "%");
        return count == null ? 0 : count;
    }
}
