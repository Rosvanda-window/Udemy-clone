package com.elearning.gateway;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * The front door rules: who may pass without a token, who needs a valid JWT.
 * The gateway only checks that the token is real. Each service decides what a role may do.
 */
@Configuration
@EnableWebSecurity
class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults())
                // No cookies, no session: the browser sends a Bearer token, so CSRF does not apply.
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health/**", "/actuator/info").permitAll()
                        // Internal endpoints are for service-to-service calls only.
                        .requestMatchers("/internal/**").denyAll()
                        // Public: catalog, review list, Mux webhook, lecture playback.
                        .requestMatchers(HttpMethod.GET, "/api/v1/catalog/**", "/api/v1/categories").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/courses/*/reviews").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/webhooks/mux").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/lectures/*/playback").permitAll()
                        .anyRequest().authenticated())
                // Errors from the gateway itself use the same JSON shape as the services.
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, ex) -> writeProblem(response, 401,
                                "Unauthorized", "UNAUTHORIZED", "Please sign in to continue."))
                        .accessDeniedHandler((request, response, ex) -> writeProblem(response, 403,
                                "Forbidden", "FORBIDDEN", "You do not have permission to do this.")))
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(Customizer.withDefaults())
                        .authenticationEntryPoint((request, response, ex) -> writeProblem(response, 401,
                                "Unauthorized", "UNAUTHORIZED", "Please sign in to continue.")));
        return http.build();
    }

    private static void writeProblem(jakarta.servlet.http.HttpServletResponse response, int status, String title,
                                     String code, String detail) throws java.io.IOException {
        response.setStatus(status);
        response.setContentType("application/problem+json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"status\":" + status + ",\"title\":\"" + title + "\",\"detail\":\"" + detail
                + "\",\"code\":\"" + code + "\",\"fieldErrors\":{}}");
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${gateway.cors.allowed-origins}") String allowedOrigins) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.stream(allowedOrigins.split(",")).map(String::trim).toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "X-Request-Id"));
        config.setExposedHeaders(List.of("X-Request-Id", "Retry-After"));
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
