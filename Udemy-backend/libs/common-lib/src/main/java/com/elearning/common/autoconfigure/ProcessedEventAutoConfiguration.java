package com.elearning.common.autoconfigure;

import com.elearning.common.idempotency.ProcessedEvent;
import com.elearning.common.idempotency.ProcessedEventGuard;
import com.elearning.common.idempotency.ProcessedEventRepository;
import jakarta.persistence.EntityManager;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.AutoConfigurationPackage;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Idempotent-consumer support ({@code processed_events}). Active when the service has JPA and RabbitMQ;
 * switch off with {@code elearning.processed-events.enabled=false} in a service that only publishes.
 * Same ordering rule as {@link OutboxAutoConfiguration}.
 */
@AutoConfiguration(beforeName = {
        "org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration",
        "org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration"
})
@ConditionalOnClass({EntityManager.class, JpaRepository.class, RabbitTemplate.class})
@ConditionalOnProperty(prefix = "elearning.processed-events", name = "enabled", havingValue = "true", matchIfMissing = true)
@AutoConfigurationPackage(basePackageClasses = ProcessedEvent.class)
public class ProcessedEventAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public ProcessedEventGuard processedEventGuard(ProcessedEventRepository repository) {
        return new ProcessedEventGuard(repository);
    }
}
