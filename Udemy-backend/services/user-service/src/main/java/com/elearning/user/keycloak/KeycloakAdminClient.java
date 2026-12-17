package com.elearning.user.keycloak;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Talks to the Keycloak Admin API with the service account of the {@code user-service-admin} client.
 * Keycloak owns the roles. This service only asks Keycloak to change them.
 */
@Component
public class KeycloakAdminClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE = new ParameterizedTypeReference<>() {
    };

    private static final ParameterizedTypeReference<List<Map<String, Object>>> LIST_TYPE = new ParameterizedTypeReference<>() {
    };

    private static final int MAX_USERS_PER_ROLE = 1000;

    private final RestClient http = RestClient.create();
    private final String baseUrl;
    private final String realm;
    private final String clientId;
    private final String clientSecret;

    KeycloakAdminClient(@Value("${keycloak.url}") String baseUrl,
                        @Value("${keycloak.realm}") String realm,
                        @Value("${keycloak.admin.client-id}") String clientId,
                        @Value("${keycloak.admin.client-secret}") String clientSecret) {
        this.baseUrl = baseUrl;
        this.realm = realm;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }

    /** Adds a realm role to a user. Safe to call again: Keycloak ignores a role the user already has. */
    public void addRealmRole(UUID userId, String roleName) {
        try {
            String bearer = "Bearer " + fetchToken();
            Map<String, Object> role = http.get()
                    .uri(baseUrl + "/admin/realms/{realm}/roles/{role}", realm, roleName)
                    .header(HttpHeaders.AUTHORIZATION, bearer)
                    .retrieve()
                    .body(MAP_TYPE);
            if (role == null) {
                throw unavailable(null);
            }
            http.post()
                    .uri(baseUrl + "/admin/realms/{realm}/users/{id}/role-mappings/realm", realm, userId)
                    .header(HttpHeaders.AUTHORIZATION, bearer)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(List.of(Map.of("id", role.get("id"), "name", role.get("name"))))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException e) {
            throw unavailable(e);
        }
    }

    /** Ids of the users that have a realm role (the first {@value #MAX_USERS_PER_ROLE}). Used by the admin users list. */
    public Set<UUID> userIdsWithRealmRole(String roleName) {
        try {
            List<Map<String, Object>> users = http.get()
                    .uri(baseUrl + "/admin/realms/{realm}/roles/{role}/users?first=0&max={max}", realm, roleName,
                            MAX_USERS_PER_ROLE)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + fetchToken())
                    .retrieve()
                    .body(LIST_TYPE);
            Set<UUID> ids = new HashSet<>();
            if (users != null) {
                for (Map<String, Object> user : users) {
                    if (user.get("id") instanceof String id) {
                        ids.add(UUID.fromString(id));
                    }
                }
            }
            return ids;
        } catch (RestClientException e) {
            throw unavailable(e);
        }
    }

    private String fetchToken() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        Map<String, Object> response = http.post()
                .uri(baseUrl + "/realms/{realm}/protocol/openid-connect/token", realm)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(MAP_TYPE);
        if (response == null || !(response.get("access_token") instanceof String token)) {
            throw unavailable(null);
        }
        return token;
    }

    private static ApiException unavailable(Exception cause) {
        ApiException exception = new ApiException(HttpStatus.BAD_GATEWAY, "KEYCLOAK_UNAVAILABLE",
                "We could not update the account role. Please try again in a moment.");
        if (cause != null) {
            exception.initCause(cause);
        }
        return exception;
    }
}
