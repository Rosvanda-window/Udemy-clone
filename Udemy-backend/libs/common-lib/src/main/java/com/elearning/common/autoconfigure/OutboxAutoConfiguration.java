package com.elearning.common.autoconfigure;

import com.elearning.common.outbox.OutboxEvent;
import com.elearning.common.outbox.OutboxEventRepository;
import com.elearning.common.outbox.OutboxPublisher;
import com.elearning.common.outbox.OutboxWriter;
import jakarta.persistence.EntityManager;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurationPackage;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.transaction.PlatformTransactionManager;
import tools.jackson.databind.json.JsonMapper;

/**
 * Outbox support. Active when the service has JPA and RabbitMQ on the classpath;
 * switch off with {@code elearning.outbox.enabled=false} (e.g. a consumer-only service such as notification-service).
 *
 * <p>{@link AutoConfigurationPackage} adds {@code com.elearning.common.outbox} to the packages Spring Boot scans
 * for entities and repositories, so it must run before the JPA auto-configurations. Do not use {@code @EntityScan}
 * in a service: it replaces those packages and drops this entity.
 */
@AutoConfiguration(beforeName = {
        "org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration",
        "org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration"
})
@ConditionalOnClass({EntityManager.class, JpaRepository.class, RabbitTemplate.class, JsonMapper.class})
@ConditionalOnProperty(prefix = "elearning.outbox", name = "enabled", havingValue = "true", matchIfMissing = true)
@AutoConfigurationPackage(basePackageClasses = OutboxEvent.class)
@EnableScheduling
public class OutboxAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public OutboxWriter outboxWriter(OutboxEventRepository repository, JsonMapper jsonMapper) {
        return new OutboxWriter(repository, jsonMapper);
    }

    @Bean
    @ConditionalOnMissingBean
    public OutboxPublisher outboxPublisher(OutboxEventRepository repository,
                                           RabbitTemplate rabbitTemplate,
                                           PlatformTransactionManager transactionManager) {
        return new OutboxPublisher(repository, rabbitTemplate, transactionManager);
    }
}
