package com.elearning.common.idempotency;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import org.springframework.data.domain.Persistable;

/**
 * An event this service has already handled. Every consuming service creates the table in its first migration:
 * <pre>
 * CREATE TABLE processed_events (
 *     event_id     UUID PRIMARY KEY,
 *     routing_key  VARCHAR(100) NOT NULL,
 *     processed_at TIMESTAMPTZ  NOT NULL,
 *     created_at   TIMESTAMPTZ  NOT NULL,
 *     updated_at   TIMESTAMPTZ  NOT NULL
 * );
 * </pre>
 */
@Entity
@Table(name = "processed_events")
public class ProcessedEvent implements Persistable<UUID> {

    @Id
    @Column(name = "event_id")
    private UUID eventId;

    @Column(name = "routing_key", nullable = false, length = 100)
    private String routingKey;

    @Column(name = "processed_at", nullable = false)
    private Instant processedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Transient
    private boolean isNew = true;

    protected ProcessedEvent() {
        // for JPA
    }

    public ProcessedEvent(UUID eventId, String routingKey, Instant processedAt) {
        this.eventId = eventId;
        this.routingKey = routingKey;
        this.processedAt = processedAt;
        this.createdAt = processedAt;
        this.updatedAt = processedAt;
    }

    @Override
    public UUID getId() {
        return eventId;
    }

    @Override
    public boolean isNew() {
        return isNew;
    }

    @PostLoad
    @PostPersist
    void markNotNew() {
        this.isNew = false;
    }

    public String getRoutingKey() {
        return routingKey;
    }

    public Instant getProcessedAt() {
        return processedAt;
    }
}
