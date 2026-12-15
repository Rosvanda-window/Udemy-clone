package com.elearning.user.profile;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;

class RolesTest {

    private static Jwt.Builder token() {
        return Jwt.withTokenValue("t").header("alg", "none").subject("s");
    }

    @Test
    void readsAppRolesAndIgnoresKeycloakDefaults() {
        Jwt jwt = token()
                .claim("realm_access", Map.of("roles", List.of("offline_access", "INSTRUCTOR", "LEARNER")))
                .build();

        assertThat(Roles.from(jwt)).containsExactly("INSTRUCTOR", "LEARNER");
    }

    @Test
    void noRealmAccessMeansNoRoles() {
        assertThat(Roles.from(token().claim("x", "y").build())).isEmpty();
    }
}
