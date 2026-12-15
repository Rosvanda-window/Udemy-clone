package com.elearning.learning.certificate;

import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import org.springframework.web.util.HtmlUtils;

/**
 * Draws the certificate. The built-in PDF fonts are used, so only Latin letters print.
 * (A learner name in Khmer needs an embedded font. That is a decision for later.)
 */
public final class CertificatePdf {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("MMMM d, yyyy", Locale.ENGLISH);

    private CertificatePdf() {
    }

    public static byte[] render(String learnerName, String courseTitle, String instructorName,
                                java.time.Instant completedAt, String certificateId) {
        String html = html(learnerName, courseTitle, instructorName,
                DATE.format(LocalDate.ofInstant(completedAt, ZoneOffset.UTC)), certificateId);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.withHtmlContent(html, null);
            builder.toStream(out);
            builder.run();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Could not draw the certificate", e);
        }
    }

    /** Every value from outside is escaped, so a name cannot break the page. */
    static String html(String learnerName, String courseTitle, String instructorName, String date, String certificateId) {
        return """
                <?xml version="1.0" encoding="UTF-8"?>
                <!DOCTYPE html>
                <html>
                <head>
                <style>
                  @page { size: A4 landscape; margin: 28pt; }
                  body { font-family: serif; text-align: center; color: #1c1d1f; border: 4pt solid #a435f0; padding: 36pt 20pt; }
                  .brand { font-family: sans-serif; font-size: 22pt; font-weight: bold; color: #a435f0; }
                  .small { font-family: sans-serif; font-size: 11pt; color: #6a6f73; }
                  h1 { font-size: 34pt; margin: 22pt 0 6pt 0; }
                  .name { font-size: 28pt; margin: 14pt 0; border-bottom: 1pt solid #d1d7dc; padding-bottom: 8pt; }
                  .course { font-size: 20pt; font-weight: bold; margin: 12pt 0; }
                </style>
                </head>
                <body>
                  <div class="brand">Rean</div>
                  <h1>Certificate of Completion</h1>
                  <div class="small">This certifies that</div>
                  <div class="name">%s</div>
                  <div class="small">has successfully completed the course</div>
                  <div class="course">%s</div>
                  <div class="small">Instructor: %s</div>
                  <div class="small">Completed on %s</div>
                  <div class="small" style="margin-top: 26pt;">Certificate ID: %s</div>
                </body>
                </html>
                """.formatted(HtmlUtils.htmlEscape(learnerName), HtmlUtils.htmlEscape(courseTitle),
                HtmlUtils.htmlEscape(instructorName), HtmlUtils.htmlEscape(date), HtmlUtils.htmlEscape(certificateId));
    }
}
