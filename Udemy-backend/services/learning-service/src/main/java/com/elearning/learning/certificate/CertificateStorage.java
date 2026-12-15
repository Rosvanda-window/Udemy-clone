package com.elearning.learning.certificate;

import java.time.Duration;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

/** Keeps the certificate PDFs in S3. The key is always the same for one learner and one course. */
@Component
public class CertificateStorage {

    public record DownloadLink(String url, long expiresInSeconds) {
    }

    private final S3Client s3;
    private final S3Presigner presigner;
    private final String bucket;
    private final Duration linkLifetime;

    CertificateStorage(S3Client s3, S3Presigner presigner,
                       @Value("${storage.bucket}") String bucket,
                       @Value("${storage.download-url-minutes:10}") long downloadMinutes) {
        this.s3 = s3;
        this.presigner = presigner;
        this.bucket = bucket;
        this.linkLifetime = Duration.ofMinutes(downloadMinutes);
    }

    public static String keyFor(UUID userId, UUID courseId) {
        return "certificates/" + userId + "/" + courseId + ".pdf";
    }

    public void put(String key, byte[] pdf) {
        s3.putObject(PutObjectRequest.builder().bucket(bucket).key(key).contentType("application/pdf").build(),
                RequestBody.fromBytes(pdf));
    }

    public boolean exists(String key) {
        try {
            s3.headObject(HeadObjectRequest.builder().bucket(bucket).key(key).build());
            return true;
        } catch (NoSuchKeyException e) {
            return false;
        }
    }

    public DownloadLink downloadLink(String key, String fileName) {
        GetObjectRequest get = GetObjectRequest.builder().bucket(bucket).key(key)
                .responseContentType("application/pdf")
                .responseContentDisposition("attachment; filename=\"" + fileName + "\"")
                .build();
        String url = presigner.presignGetObject(GetObjectPresignRequest.builder()
                .signatureDuration(linkLifetime).getObjectRequest(get).build()).url().toString();
        return new DownloadLink(url, linkLifetime.toSeconds());
    }
}
