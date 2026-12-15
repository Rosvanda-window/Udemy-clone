package com.elearning.learning.certificate;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

import org.junit.jupiter.api.Test;

class CertificatePdfTest {

    @Test
    void makesAPdf() {
        byte[] pdf = CertificatePdf.render("Sok Dara", "Java for Beginners", "Dr. Chan", Instant.parse("2026-12-01T10:00:00Z"), "CERT-ABC12345");
        assertThat(new String(pdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        assertThat(pdf.length).isGreaterThan(1000);
    }

    @Test
    void escapesNamesSoThePageCannotBreak() {
        String html = CertificatePdf.html("A <b>&</b> B", "C", "D", "December 1, 2026", "CERT-1");
        assertThat(html).contains("A &lt;b&gt;&amp;&lt;/b&gt; B").doesNotContain("<b>");
        byte[] pdf = CertificatePdf.render("A <b>&</b> B", "Tom & Jerry", "D", Instant.now(), "CERT-1");
        assertThat(pdf.length).isGreaterThan(1000);
    }

    @Test
    void keyIsTheSameEveryTime() {
        java.util.UUID user = java.util.UUID.randomUUID();
        java.util.UUID course = java.util.UUID.randomUUID();
        assertThat(CertificateStorage.keyFor(user, course)).isEqualTo(CertificateStorage.keyFor(user, course))
                .isEqualTo("certificates/" + user + "/" + course + ".pdf");
    }
}
