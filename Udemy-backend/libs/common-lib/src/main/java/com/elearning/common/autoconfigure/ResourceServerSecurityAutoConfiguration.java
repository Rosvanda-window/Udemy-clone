package com.elearning.common.autoconfigure;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import com.elearning.common.security.InternalApiKeyFilter;
import com.elearning.common.security.KeycloakRealmRoleConverter;
import com.elearning.common.security.SecurityExceptionHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;

/**
 * JWT resource server for every service that adds the oauth2-resource-server starter.
 * Keycloak realm roles become {@code ROLE_<role>} authorities, so {@code @PreAuthorize("hasRole('ADMIN')")} works.
 *
 * <p>Public paths: actuator health/info, OpenAPI docs, plus {@code elearning.security.public-paths}
 * (comma-separated Ant/path patterns). {@code /internal/**} needs the {@code X-Internal-Key} header
 * ({@code internal.api-key}, from {@code INTERNAL_API_KEY}). A service that needs more control defines its own {@link SecurityFilterChain}.
 * The issuer comes from {@code spring.security.oauth2.resourceserver.jwt.issuer-uri}.
 */
@AutoConfiguration(beforeName = {
        "org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration",
        "org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration",
        "org.springframework.boot.security.oauth2.server.resource.autoconfigure.servlet.OAuth2ResourceServerAutoConfiguration"
})
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnClass({HttpSecurity.class, Jwt.class, JwtAuthenticationConverter.class})
@EnableMethodSecurity
public class ResourceServerSecurityAutoConfiguration {

    static final List<String> DEFAULT_PUBLIC_PATHS = List.of(
            "/actuator/health/**",
            "/actuator/info",
            "/v3/api-docs/**",
            "/swagger-ui/**",
            "/swagger-ui.html",
            "/error"
    );

    @Bean
    @ConditionalOnMissingBean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new KeycloakRealmRoleConverter());
        return converter;
    }

    @Bean
    @ConditionalOnMissingBean(SecurityFilterChain.class)
    public SecurityFilterChain elearningSecurityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter,
            @Value("${elearning.security.public-paths:}") String[] extraPublicPaths,
            @Value("${internal.api-key:dev-internal-api-key-change-me}") String internalApiKey) throws Exception {
        List<String> publicPaths = new ArrayList<>(DEFAULT_PUBLIC_PATHS);
        Arrays.stream(extraPublicPaths).map(String::trim).filter(p -> !p.isEmpty()).forEach(publicPaths::add);

        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // /internal/** is for other services only: they prove it with the X-Internal-Key header.
                .addFilterBefore(new InternalApiKeyFilter(internalApiKey), BearerTokenAuthenticationFilter.class)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(publicPaths.toArray(String[]::new)).permitAll()
                        .requestMatchers("/internal/**").hasRole(InternalApiKeyFilter.ROLE)
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));
        return http.build();
    }

    @Bean
    @ConditionalOnMissingBean
    public SecurityExceptionHandler securityExceptionHandler() {
        return new SecurityExceptionHandler();
    }
}
