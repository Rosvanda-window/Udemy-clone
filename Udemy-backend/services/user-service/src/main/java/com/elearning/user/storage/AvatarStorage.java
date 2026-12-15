package com.elearning.user.storage;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

import com.elearning.common.error.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

/** Avatars live in the private bucket under {@code avatars/<userId>/}. The database keeps only the key. */
@Component
public class AvatarStorage {

    private static final Duration UPLOAD_TTL = Duration.ofMinutes(10);
    private static final Duration VIEW_TTL = Duration.ofHours(1);
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp");

    private final S3Presigner presigner;
    private final String bucket;

    AvatarStorage(S3Presigner presigner, @Value("${storage.bucket}") String bucket) {
        this.presigner = presigner;
        this.bucket = bucket;
    }

    public record UploadTarget(String uploadUrl, String key, String contentType, long expiresInSeconds) {
    }

    /** A URL the browser can PUT the file to. The browser must send the same Content-Type header. */
    public UploadTarget presignUpload(UUID userId, String contentType) {
        String extension = EXTENSIONS.get(contentType);
        if (extension == null) {
            throw ApiException.badRequest("AVATAR_TYPE_NOT_ALLOWED", "Use a PNG, JPG or WebP image.");
        }
        String key = "avatars/" + userId + "/" + UUID.randomUUID() + "." + extension;
        PutObjectRequest put = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(contentType)
                .build();
        String url = presigner.presignPutObject(r -> r.signatureDuration(UPLOAD_TTL).putObjectRequest(put))
                .url().toString();
        return new UploadTarget(url, key, contentType, UPLOAD_TTL.toSeconds());
    }

    /** A key is valid for a user only if it is inside that user's own folder. */
    public boolean ownsKey(UUID userId, String key) {
        return key.startsWith("avatars/" + userId + "/");
    }

    /** A temporary link to show the image. Null when the user has no avatar. */
    public String urlFor(String key) {
        if (key == null || key.isBlank()) {
            return null;
        }
        GetObjectRequest get = GetObjectRequest.builder().bucket(bucket).key(key).build();
        return presigner.presignGetObject(r -> r.signatureDuration(VIEW_TTL).getObjectRequest(get))
                .url().toString();
    }
}
