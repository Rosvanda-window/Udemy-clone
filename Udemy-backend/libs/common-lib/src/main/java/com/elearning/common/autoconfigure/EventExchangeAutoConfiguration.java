package com.elearning.common.autoconfigure;

import com.elearning.common.event.EventRoutingKeys;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;

/**
 * The shared topic exchange {@code elearning.events}. Every service that uses RabbitMQ gets the same declaration,
 * so the exchange exists whichever service starts first (publisher or consumer).
 */
@AutoConfiguration
@ConditionalOnClass({TopicExchange.class, RabbitTemplate.class})
public class EventExchangeAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean(name = "elearningEventsExchange")
    public TopicExchange elearningEventsExchange() {
        return new TopicExchange(EventRoutingKeys.EXCHANGE, true, false);
    }
}
