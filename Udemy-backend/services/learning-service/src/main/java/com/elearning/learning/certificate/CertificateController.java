package com.elearning.learning.certificate;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/certificates")
public class CertificateController {

    private final CertificateService service;

    CertificateController(CertificateService service) {
        this.service = service;
    }

    /** A temporary link to the PDF: {@code { url, expiresInSeconds }}. */
    @GetMapping("/{courseId}")
    public CertificateStorage.DownloadLink download(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID courseId) {
        return service.download(jwt, courseId);
    }
}
