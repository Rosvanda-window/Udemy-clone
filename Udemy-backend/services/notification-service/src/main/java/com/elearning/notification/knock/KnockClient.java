package com.elearning.notification.knock;

import java.util.Map;

/** Starts a Knock workflow (an email). Behind an interface so tests do not call the real Knock. */
public interface KnockClient {

    /**
     * Who gets the message. {@code email} and {@code name} are optional: Knock keeps what it already knows
     * about the person, and only needs them the first time it sees the id.
     */
    record Recipient(String id, String email, String name) {

        public static Recipient of(Object id, String email, String name) {
            return new Recipient(String.valueOf(id), email, name);
        }

        public static Recipient idOnly(Object id) {
            return new Recipient(String.valueOf(id), null, null);
        }
    }

    /** @throws KnockException if Knock refused the call or could not be reached after the retries. */
    void trigger(String workflowKey, Recipient recipient, Map<String, Object> data);
}
