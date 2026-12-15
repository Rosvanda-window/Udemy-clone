package com.elearning.common.autoconfigure;

import com.elearning.common.web.InternalClientFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.web.client.RestClient;

/** Lets a service call another service by name (Eureka) with the X-Internal-Key header. */
@AutoConfiguration
@ConditionalOnClass({LoadBalanced.class, RestClient.class})
public class InternalClientAutoConfiguration {

    /** Calls to {@code http://<service-name>} are resolved through Eureka. */
    @Bean
    @LoadBalanced
    @ConditionalOnMissingBean(name = "internalLoadBalancedRestClientBuilder")
    public RestClient.Builder internalLoadBalancedRestClientBuilder() {
        return RestClient.builder();
    }

    @Bean
    @ConditionalOnMissingBean
    public InternalClientFactory internalClientFactory(
            @Qualifier("internalLoadBalancedRestClientBuilder") RestClient.Builder loadBalancedBuilder,
            Environment environment,
            @Value("${internal.api-key:dev-internal-api-key-change-me}") String apiKey) {
        return new InternalClientFactory(loadBalancedBuilder, environment, apiKey);
    }
}
