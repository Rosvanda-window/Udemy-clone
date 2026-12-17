package com.elearning.payment.bakong;

import java.net.http.HttpClient;
import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import java.math.BigDecimal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/**
 * Calls the Bakong Open API with the token from the environment.
 * <p>
 * NOTE: the paths and the JSON field names below come from the public Bakong documentation as we know it.
 * They are NOT yet checked against a real Bakong account. Check them with the sandbox before going live.
 * The code accepts both a short answer (only md5 and status) and a full answer (with amount and hash):
 * when the bulk answer has no amount, it asks for the details of that one payment.
 */
@Component
class HttpBakongClient implements BakongClient {

    private static final Logger log = LoggerFactory.getLogger(HttpBakongClient.class);

    record BulkResponse(Integer responseCode, List<BulkItem> data) {
    }

    record BulkItem(String md5, String status, String hash, BigDecimal amount, String currency,
                    Long createdDateMs, Long acknowledgedDateMs, DetailData data) {
    }

    record DetailResponse(Integer responseCode, DetailData data) {
    }

    record DetailData(String hash, String md5, BigDecimal amount, String currency,
                      Long createdDateMs, Long acknowledgedDateMs) {
    }

    private final RestClient http;
    private final boolean configured;
    private boolean warnedNotConfigured;
    /** Bakong answers a plain nginx 403 on the list endpoint for some networks. Then we ask one payment at a time. */
    private volatile boolean listEndpointBlocked;

    HttpBakongClient(@Value("${bakong.api-base-url}") String baseUrl,
                     @Value("${bakong.token:}") String token,
                     @Value("${bakong.timeout-seconds:5}") long timeoutSeconds) {
        this.configured = !token.isBlank() && !token.startsWith("replace-me");
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(timeoutSeconds)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(client);
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        this.http = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .defaultHeaders(headers -> {
                    headers.setBearerAuth(token);
                    // The Bakong gateway (nginx) answers a bare "Java-http-client" with a 403 page.
                    headers.set(HttpHeaders.USER_AGENT, "Mozilla/5.0 (compatible; Rean-Payments/1.0)");
                })
                .build();
    }

    @Override
    public Map<String, PaidTransaction> findPaid(Collection<String> md5Values) {
        if (md5Values.isEmpty()) {
            return Map.of();
        }
        if (!configured) {
            if (!warnedNotConfigured) {
                warnedNotConfigured = true;
                log.warn("BAKONG_TOKEN is not set. No payment can be confirmed, payments will expire.");
            }
            return Map.of();
        }
        if (listEndpointBlocked) {
            return findOneByOne(md5Values);
        }
        try {
            BulkResponse response = http.post()
                    .uri("/v1/check_transaction_by_md5_list")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(List.copyOf(md5Values))
                    .retrieve()
                    .body(BulkResponse.class);
            Map<String, PaidTransaction> paid = new HashMap<>();
            if (response == null || response.data() == null) {
                return paid;
            }
            for (BulkItem item : response.data()) {
                if (item.md5() == null || (item.status() != null && !"SUCCESS".equalsIgnoreCase(item.status()))) {
                    continue;
                }
                // The real Bakong answer nests the details in "data". A flat answer is also accepted.
                DetailData nested = item.data();
                PaidTransaction transaction = nested != null && nested.hash() != null && nested.amount() != null
                        ? new PaidTransaction(item.md5(), nested.hash(), nested.amount(), nested.currency(), time(nested.acknowledgedDateMs(), nested.createdDateMs()))
                        : item.amount() != null && item.hash() != null
                        ? new PaidTransaction(item.md5(), item.hash(), item.amount(), item.currency(), time(item.acknowledgedDateMs(), item.createdDateMs()))
                        : details(item.md5());
                if (transaction != null) {
                    paid.put(item.md5(), transaction);
                }
            }
            return paid;
        } catch (RestClientResponseException e) {
            if (e.getStatusCode().value() == 403 && !listEndpointBlocked) {
                listEndpointBlocked = true;
                log.warn("Bakong refused the list endpoint (403). Asking one payment at a time from now on.");
                return findOneByOne(md5Values);
            }
            if (e.getStatusCode().value() == 401 || e.getStatusCode().value() == 403) {
                // The body is Bakong's own error text. It never holds our token.
                String body = e.getResponseBodyAsString();
                log.error("Bakong refused our token ({}). Put a valid BAKONG_TOKEN in the environment and restart payment-service. Bakong said: {}",
                        e.getStatusCode().value(), body.length() > 300 ? body.substring(0, 300) : body);
            }
            throw new BakongUnavailableException("Bakong answered " + e.getStatusCode().value(), e);
        } catch (RuntimeException e) {
            throw new BakongUnavailableException("Bakong did not answer: " + e.getMessage(), e);
        }
    }

    /** Same answer as the list endpoint, but one call per payment. Slower, so it is only the fallback. */
    private Map<String, PaidTransaction> findOneByOne(Collection<String> md5Values) {
        Map<String, PaidTransaction> paid = new HashMap<>();
        try {
            for (String md5 : md5Values) {
                try {
                    PaidTransaction transaction = details(md5);
                    if (transaction != null) {
                        paid.put(md5, transaction);
                    }
                } catch (RestClientResponseException e) {
                    if (e.getStatusCode().value() == 404) {
                        continue; // Bakong does not know this payment: not paid
                    }
                    throw e;
                }
            }
            return paid;
        } catch (RestClientResponseException e) {
            if (e.getStatusCode().value() == 401 || e.getStatusCode().value() == 403) {
                String body = e.getResponseBodyAsString();
                log.error("Bakong refused our token ({}). Put a valid BAKONG_TOKEN in the environment and restart payment-service. Bakong said: {}",
                        e.getStatusCode().value(), body.length() > 300 ? body.substring(0, 300) : body);
            }
            throw new BakongUnavailableException("Bakong answered " + e.getStatusCode().value(), e);
        } catch (RuntimeException e) {
            throw new BakongUnavailableException("Bakong did not answer: " + e.getMessage(), e);
        }
    }

    /** The details of one paid payment. Null if Bakong says it is not paid. */
    private PaidTransaction details(String md5) {
        DetailResponse response = http.post()
                .uri("/v1/check_transaction_by_md5")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("md5", md5))
                .retrieve()
                .body(DetailResponse.class);
        if (response == null || response.data() == null || response.data().hash() == null) {
            return null;
        }
        DetailData data = response.data();
        return new PaidTransaction(md5, data.hash(), data.amount(), data.currency(),
                time(data.acknowledgedDateMs(), data.createdDateMs()));
    }

    private static Instant time(Long acknowledgedMs, Long createdMs) {
        Long ms = acknowledgedMs != null ? acknowledgedMs : createdMs;
        return ms == null ? Instant.now() : Instant.ofEpochMilli(ms);
    }
}
