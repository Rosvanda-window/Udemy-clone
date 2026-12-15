package com.elearning.common.outbox;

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
 * One event waiting to be published. Saved in the same transaction as the business change
 * (through {@link OutboxWriter}) and published by {@link OutboxPublisher}.
 *
 * <p>Every publishing service creates the table in its first Flyway migration:
 * <pre>
 * CREATE TABLE outbox_events (
 *     id          UUID PRIMARY KEY,          -- = eventId
 *     routing_key VARCHAR(100) NOT NULL,
 *     payload     TEXT         NOT NULL,     -- event JSON
 *     created_at  TIMESTAMPTZ  NOT NULL,
 *     updated_at  TIMESTAMPTZ  NOT NULL,
 *     sent_at     TIMESTAMPTZ
 * );
 * CREATE INDEX idx_outbox_events_unsent ON outbox_events (created_at) WHERE sent_at IS NULL;
 * </pre>
 */
@Entity
@Table(name = "outbox_events")
public class OutboxEvent implements Persistable<UUID> {

    @Id
    private UUID id;

    @Column(name = "routing_key", nullable = false, length = 100)
    private String routingKey;

    @Column(name = "payload", nullable = false, columnDefinition = "text")
    private String payload;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "sent_at")
    private Instant sentAt;

    @Transient
    private boolean isNew = true;

    protected OutboxEvent() {
        // for JPA
    }

    public OutboxEvent(UUID id, String routingKey, String payload, Instant createdAt) {
        this.id = id;
        this.routingKey = routingKey;
        this.payload = payload;
        this.createdAt = createdAt;
        this.updatedAt = createdAt;
    }

    public void markSent(Instant when) {
        this.sentAt = when;
        this.updatedAt = when;
    }

    @Override
    public UUID getId() {
        return id;
    }

    /** Ids are assigned (eventId), so tell Spring Data to persist instead of merge. */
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

    public String getPayload() {
        return payload;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getSentAt() {
        return sentAt;
    }
}
