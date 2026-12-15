package com.elearning.user.profile;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.security.oauth2.jwt.Jwt;

/** Reads the app roles from the Keycloak token (realm_access.roles). */
public final class Roles {

    public static final String INSTRUCTOR = "INSTRUCTOR";

    private static final Set<String> APP_ROLES = Set.of("LEARNER", "INSTRUCTOR", "ADMIN");

    private Roles() {
    }

    public static List<String> from(Jwt jwt) {
        Map<String, Object> realmAccess = jwt.getClaim("realm_access");
        if (realmAccess == null || !(realmAccess.get("roles") instanceof Collection<?> roles)) {
            return List.of();
        }
        return roles.stream()
                .filter(String.class::isInstance)
                .map(String.class::cast)
                .filter(APP_ROLES::contains)
                .sorted()
                .toList();
    }
}
