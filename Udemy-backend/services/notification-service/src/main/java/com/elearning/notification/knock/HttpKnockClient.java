package com.elearning.notification.knock;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/**
 * Calls {@code POST /v1/workflows/{key}/trigger} with the secret key from the environment.
 * Server errors and timeouts are tried again a few times. A 4xx answer is a mistake in our call or our setup
 * (for example a wrong key or an unknown workflow), so it is not tried again.
 * Without a key nothing is sent: the call is skipped with a warning, so local work does not need Knock.
 */
@Component
class HttpKnockClient implements KnockClient {

    private static final Logger log = LoggerFactory.getLogger(HttpKnockClient.class);

    private final RestClient http;
    private final boolean configured;
    private final int maxAttempts;
    private final long retryDelayMs;
    private boolean warnedNotConfigured;

    HttpKnockClient(@Value("${knock.api-base-url}") String baseUrl,
                    @Value("${knock.api-key:}") String apiKey,
                    @Value("${knock.timeout-seconds:5}") long timeoutSeconds,
                    @Value("${knock.max-attempts:3}") int maxAttempts,
                    @Value("${knock.retry-delay-ms:1000}") long retryDelayMs) {
        this.configured = !apiKey.isBlank() && !apiKey.startsWith("replace-me");
        this.maxAttempts = Math.max(maxAttempts, 1);
        this.retryDelayMs = retryDelayMs;
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(timeoutSeconds)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(client);
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        this.http = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .defaultHeaders(headers -> headers.setBearerAuth(apiKey))
                .build();
    }

    @Override
    public void trigger(String workflowKey, Recipient recipient, Map<String, Object> data) {
        if (!configured) {
            if (!warnedNotConfigured) {
                warnedNotConfigured = true;
                log.warn("KNOCK_API_KEY is not set. No email is sent. Events are marked as handled anyway.");
            }
            return;
        }
        Map<String, Object> person = new LinkedHashMap<>();
        person.put("id", recipient.id());
        if (recipient.email() != null) {
            person.put("email", recipient.email());
        }
        if (recipient.name() != null) {
            person.put("name", recipient.name());
        }
        Map<String, Object> body = Map.of("recipients", List.of(person), "data", data);

        RuntimeException last = null;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                http.post().uri("/v1/workflows/{key}/trigger", workflowKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .toBodilessEntity();
                return;
            } catch (RestClientResponseException e) {
                if (e.getStatusCode().is4xxClientError() && e.getStatusCode().value() != 429) {
                    log.error("Knock refused workflow '{}' with {}. Check KNOCK_API_KEY and the workflow key in the Knock dashboard.",
                            workflowKey, e.getStatusCode().value());
                    throw new KnockException("Knock answered " + e.getStatusCode().value(), e);
                }
                last = e;
            } catch (RuntimeException e) {
                last = e;
            }
            log.warn("Knock call for workflow '{}' failed (attempt {} of {}): {}", workflowKey, attempt, maxAttempts, last.getMessage());
            pause();
        }
        throw new KnockException("Knock did not accept workflow '" + workflowKey + "' after " + maxAttempts + " attempts", last);
    }

    private void pause() {
        try {
            Thread.sleep(retryDelayMs);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
