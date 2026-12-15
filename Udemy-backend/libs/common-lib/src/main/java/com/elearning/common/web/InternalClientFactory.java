package com.elearning.common.web;

import java.net.http.HttpClient;
import java.time.Duration;

import org.springframework.core.env.Environment;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/**
 * Builds a {@link RestClient} for calling another service's {@code /internal/**} endpoints.
 * <pre>
 * RestClient courses = internalClients.forService("course-service");
 * </pre>
 * The service name is looked up in Eureka. For tests (or no Eureka) set {@code services.<name>.url},
 * for example {@code services.course-service.url=http://localhost:9999}, and that URL is used instead.
 */
public class InternalClientFactory {

    public static final String INTERNAL_KEY_HEADER = "X-Internal-Key";

    private static final Duration DEFAULT_TIMEOUT = Duration.ofSeconds(5);

    private final RestClient.Builder loadBalancedBuilder;
    private final Environment environment;
    private final String apiKey;

    public InternalClientFactory(RestClient.Builder loadBalancedBuilder, Environment environment, String apiKey) {
        this.loadBalancedBuilder = loadBalancedBuilder;
        this.environment = environment;
        this.apiKey = apiKey;
    }

    public RestClient forService(String serviceName) {
        return forService(serviceName, DEFAULT_TIMEOUT);
    }

    public RestClient forService(String serviceName, Duration timeout) {
        String fixedUrl = environment.getProperty("services." + serviceName + ".url");
        RestClient.Builder builder = (fixedUrl != null && !fixedUrl.isBlank())
                ? RestClient.builder().baseUrl(fixedUrl)
                : loadBalancedBuilder.clone().baseUrl("http://" + serviceName);

        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(timeout).build());
        requestFactory.setReadTimeout(timeout);

        return builder
                .requestFactory(requestFactory)
                .defaultHeader(INTERNAL_KEY_HEADER, apiKey)
                .build();
    }
}
