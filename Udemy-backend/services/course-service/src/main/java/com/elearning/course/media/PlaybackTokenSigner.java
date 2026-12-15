package com.elearning.course.media;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;

import com.elearning.common.error.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Makes the short-lived signed playback token that Mux Player needs for a signed playback id.
 * It is a JWT (RS256) signed with the Mux signing key: {@code sub} = playback id, {@code aud} = "v".
 * The private key is the base64 text Mux shows when the key is created (a PEM file, base64 encoded).
 */
@Component
public class PlaybackTokenSigner {

    private final String keyId;
    private final String privateKeyText;
    private final Duration lifetime;

    private volatile PrivateKey privateKey;

    PlaybackTokenSigner(@Value("${mux.signing-key-id}") String keyId,
                        @Value("${mux.signing-key-private}") String privateKeyText,
                        @Value("${mux.playback-token-minutes}") long minutes) {
        this.keyId = keyId;
        this.privateKeyText = privateKeyText;
        this.lifetime = Duration.ofMinutes(minutes);
    }

    public record PlaybackToken(String playbackId, String token, long expiresInSeconds) {
    }

    public PlaybackToken sign(String playbackId) {
        if (keyId.isBlank() || privateKeyText.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "MUX_NOT_CONFIGURED",
                    "Video playback is not set up yet. Please try again later.");
        }
        Instant expires = Instant.now().plus(lifetime);
        String header = "{\"alg\":\"RS256\",\"typ\":\"JWT\",\"kid\":\"" + keyId + "\"}";
        String payload = "{\"sub\":\"" + playbackId + "\",\"aud\":\"v\",\"exp\":" + expires.getEpochSecond()
                + ",\"kid\":\"" + keyId + "\"}";
        String unsigned = base64Url(header.getBytes(StandardCharsets.UTF_8)) + "."
                + base64Url(payload.getBytes(StandardCharsets.UTF_8));
        try {
            Signature signature = Signature.getInstance("SHA256withRSA");
            signature.initSign(key());
            signature.update(unsigned.getBytes(StandardCharsets.UTF_8));
            return new PlaybackToken(playbackId, unsigned + "." + base64Url(signature.sign()), lifetime.toSeconds());
        } catch (Exception e) {
            throw new IllegalStateException("Could not sign the playback token", e);
        }
    }

    private PrivateKey key() throws Exception {
        PrivateKey cached = privateKey;
        if (cached == null) {
            cached = parsePrivateKey(privateKeyText);
            privateKey = cached;
        }
        return cached;
    }

    /** Accepts the base64 text from Mux, or the PEM text itself. Both PKCS#1 and PKCS#8 PEM work. */
    static PrivateKey parsePrivateKey(String text) throws Exception {
        String pem = text.trim();
        if (!pem.startsWith("-----BEGIN")) {
            pem = new String(Base64.getMimeDecoder().decode(pem), StandardCharsets.UTF_8);
        }
        boolean pkcs1 = pem.contains("BEGIN RSA PRIVATE KEY");
        String body = pem.replaceAll("-----[A-Z ]+-----", "").replaceAll("\\s+", "");
        byte[] der = Base64.getDecoder().decode(body);
        if (pkcs1) {
            der = wrapPkcs1AsPkcs8(der);
        }
        return KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(der));
    }

    /** Java reads PKCS#8 only. A PKCS#1 key is put inside the PKCS#8 envelope for RSA. */
    static byte[] wrapPkcs1AsPkcs8(byte[] pkcs1) {
        byte[] version = {0x02, 0x01, 0x00};
        byte[] algorithm = {0x30, 0x0d, 0x06, 0x09, 0x2a, (byte) 0x86, 0x48, (byte) 0x86, (byte) 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00};
        byte[] octetString = der((byte) 0x04, pkcs1);
        ByteArrayOutputStream inner = new ByteArrayOutputStream();
        inner.writeBytes(version);
        inner.writeBytes(algorithm);
        inner.writeBytes(octetString);
        return der((byte) 0x30, inner.toByteArray());
    }

    private static byte[] der(byte tag, byte[] content) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(tag);
        int length = content.length;
        if (length < 128) {
            out.write(length);
        } else {
            byte[] lengthBytes = java.math.BigInteger.valueOf(length).toByteArray();
            int start = lengthBytes[0] == 0 ? 1 : 0;
            out.write(0x80 | (lengthBytes.length - start));
            out.write(lengthBytes, start, lengthBytes.length - start);
        }
        out.writeBytes(content);
        return out.toByteArray();
    }

    private static String base64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
