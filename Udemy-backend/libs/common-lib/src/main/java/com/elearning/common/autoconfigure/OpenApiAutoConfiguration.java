package com.elearning.common.autoconfigure;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.OAuthFlow;
import io.swagger.v3.oas.models.security.OAuthFlows;
import io.swagger.v3.oas.models.security.Scopes;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;

/**
 * Swagger UI setup for every service that has springdoc on its classpath.
 * <ul>
 *   <li>{@code keycloak}: the "Authorize" button logs in through Keycloak (authorization code + PKCE) and sends the Bearer token.</li>
 *   <li>{@code internalKey}: the {@code X-Internal-Key} header for {@code /internal/**} calls.</li>
 * </ul>
 * The Keycloak client {@code elearning-swagger} must exist (see keycloak/realm-export.json).
 */
@AutoConfiguration
@ConditionalOnClass(OpenAPI.class)
public class OpenApiAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public OpenAPI elearningOpenApi(
            @Value("${spring.application.name:service}") String serviceName,
            @Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri:http://localhost:8180/realms/elearning}") String issuerUri) {
        String openIdConnect = issuerUri + "/protocol/openid-connect";

        SecurityScheme keycloak = new SecurityScheme()
                .type(SecurityScheme.Type.OAUTH2)
                .description("Log in with a Keycloak account. The token is sent as a Bearer token.")
                .flows(new OAuthFlows().authorizationCode(new OAuthFlow()
                        .authorizationUrl(openIdConnect + "/auth")
                        .tokenUrl(openIdConnect + "/token")
                        .scopes(new Scopes().addString("openid", "OpenID Connect login"))));

        SecurityScheme internalKey = new SecurityScheme()
                .type(SecurityScheme.Type.APIKEY)
                .in(SecurityScheme.In.HEADER)
                .name("X-Internal-Key")
                .description("Only for /internal/** endpoints. Dev value: INTERNAL_API_KEY from .env.");

        return new OpenAPI()
                .info(new Info().title(serviceName).version("v1"))
                .components(new Components()
                        .addSecuritySchemes("keycloak", keycloak)
                        .addSecuritySchemes("internalKey", internalKey))
                // Two separate requirements = "either one".
                .addSecurityItem(new SecurityRequirement().addList("keycloak"))
                .addSecurityItem(new SecurityRequirement().addList("internalKey"));
    }
}
