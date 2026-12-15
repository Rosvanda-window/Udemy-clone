package com.elearning.course.media;

import java.util.List;
import java.util.Map;

import com.elearning.common.error.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Calls the Mux Video API with the token id and secret from the environment. */
@Component
class HttpMuxClient implements MuxClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE = new ParameterizedTypeReference<>() {
    };

    private final RestClient http;
    private final String corsOrigin;
    private final boolean configured;

    HttpMuxClient(@Value("${mux.api-base-url}") String baseUrl,
                  @Value("${mux.token-id}") String tokenId,
                  @Value("${mux.token-secret}") String tokenSecret,
                  @Value("${mux.cors-origin}") String corsOrigin) {
        this.corsOrigin = corsOrigin;
        this.configured = !tokenId.isBlank() && !tokenSecret.isBlank();
        this.http = RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeaders(headers -> headers.setBasicAuth(tokenId, tokenSecret))
                .build();
    }

    @Override
    @SuppressWarnings("unchecked")
    public DirectUpload createDirectUpload() {
        if (!configured) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "MUX_NOT_CONFIGURED",
                    "Video upload is not set up yet. Please try again later.");
        }
        try {
            Map<String, Object> body = Map.of(
                    "cors_origin", corsOrigin,
                    "new_asset_settings", Map.of("playback_policy", List.of("signed")));
            Map<String, Object> response = http.post()
                    .uri("/video/v1/uploads")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(MAP_TYPE);
            Map<String, Object> data = response == null ? null : (Map<String, Object>) response.get("data");
            if (data == null || !(data.get("id") instanceof String id) || !(data.get("url") instanceof String url)) {
                throw unavailable(null);
            }
            return new DirectUpload(id, url);
        } catch (RestClientException e) {
            throw unavailable(e);
        }
    }

    private static ApiException unavailable(Exception cause) {
        ApiException exception = new ApiException(HttpStatus.BAD_GATEWAY, "MUX_UNAVAILABLE",
                "We could not start the video upload. Please try again in a moment.");
        if (cause != null) {
            exception.initCause(cause);
        }
        return exception;
    }
}
