package com.elearning.notification;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

/**
 * Tests have no Keycloak. This decoder turns the text "userId|email|name|ROLE1,ROLE2"
 * into a token, so a test can act as any user.
 */
@TestConfiguration
public class TestJwtConfig {

    public static String token(String userId, String email, String name, String... roles) {
        String plain = String.join("|", userId, email, name, String.join(",", roles));
        // Bearer tokens may only use URL-safe characters, so the text is base64url-encoded.
        return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(plain.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    @Bean
    JwtDecoder jwtDecoder() {
        return value -> {
            String[] parts = new String(java.util.Base64.getUrlDecoder().decode(value), java.nio.charset.StandardCharsets.UTF_8).split("\\|", -1);
            List<String> roles = parts[3].isEmpty() ? List.of() : List.of(parts[3].split(","));
            Instant now = Instant.now();
            return Jwt.withTokenValue(value)
                    .header("alg", "none")
                    .subject(parts[0])
                    .claim("email", parts[1])
                    .claim("name", parts[2])
                    .claim("realm_access", Map.of("roles", roles))
                    .issuedAt(now)
                    .expiresAt(now.plusSeconds(300))
                    .build();
        };
    }
}
