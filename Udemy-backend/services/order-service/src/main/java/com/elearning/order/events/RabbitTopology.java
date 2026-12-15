package com.elearning.order.events;

import com.elearning.common.event.EventRoutingKeys;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** The queue of this service: the two payment results. */
@Configuration
class RabbitTopology {

    static final String QUEUE = "order-service.events";
    static final String DEAD_LETTER_QUEUE = QUEUE + ".dlq";

    @Bean
    Queue orderEventsQueue() {
        // A message that fails is not lost: RabbitMQ moves it to QUEUE.dlq so a person can look at it.
        return QueueBuilder.durable(QUEUE)
                .deadLetterExchange("")
                .deadLetterRoutingKey(DEAD_LETTER_QUEUE)
                .build();
    }

    @Bean
    Queue deadLetterQueue() {
        return QueueBuilder.durable(DEAD_LETTER_QUEUE).build();
    }

    @Bean
    Declarables orderEventBindings(Queue orderEventsQueue,
                                   @Qualifier("elearningEventsExchange") TopicExchange exchange) {
        return new Declarables(
                BindingBuilder.bind(orderEventsQueue).to(exchange).with(EventRoutingKeys.PAYMENT_COMPLETED),
                BindingBuilder.bind(orderEventsQueue).to(exchange).with(EventRoutingKeys.PAYMENT_EXPIRED));
    }
}
