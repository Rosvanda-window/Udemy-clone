package com.elearning.course.media;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Checks the {@code Mux-Signature} header: {@code t=<unix seconds>,v1=<hex>}, where v1 is
 * HMAC-SHA256 of "t.body" with the webhook secret. Old requests (more than 5 minutes) are refused.
 */
@Component
public class MuxSignatureVerifier {

    private static final Duration TOLERANCE = Duration.ofMinutes(5);

    private final String secret;

    MuxSignatureVerifier(@Value("${mux.webhook-secret}") String secret) {
        this.secret = secret;
    }

    public boolean verify(String header, String body) {
        return verify(header, body, Instant.now());
    }

    boolean verify(String header, String body, Instant now) {
        if (secret.isBlank() || header == null || body == null) {
            return false;
        }
        String timestamp = null;
        java.util.List<String> signatures = new java.util.ArrayList<>();
        for (String part : header.split(",")) {
            String[] pair = part.trim().split("=", 2);
            if (pair.length != 2) {
                continue;
            }
            if (pair[0].equals("t")) {
                timestamp = pair[1];
            } else if (pair[0].equals("v1")) {
                signatures.add(pair[1]);
            }
        }
        if (timestamp == null || signatures.isEmpty()) {
            return false;
        }
        try {
            Instant sentAt = Instant.ofEpochSecond(Long.parseLong(timestamp));
            if (Duration.between(sentAt, now).abs().compareTo(TOLERANCE) > 0) {
                return false;
            }
            byte[] expected = hmac(timestamp + "." + body);
            for (String signature : signatures) {
                byte[] given;
                try {
                    given = HexFormat.of().parseHex(signature);
                } catch (IllegalArgumentException e) {
                    continue;
                }
                if (MessageDigest.isEqual(expected, given)) {
                    return true;
                }
            }
            return false;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    private byte[] hmac(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("HMAC is not available", e);
        }
    }
}
