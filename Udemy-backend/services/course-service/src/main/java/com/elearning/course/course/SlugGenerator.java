package com.elearning.course.course;

import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.Locale;
import java.util.function.Predicate;

/** Makes URL-friendly slugs: "Spring Boot 4 for Beginners!" becomes "spring-boot-4-for-beginners". */
public final class SlugGenerator {

    private static final String ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int MAX_LENGTH = 80;

    private SlugGenerator() {
    }

    public static String slugify(String text, String fallback) {
        String ascii = Normalizer.normalize(text == null ? "" : text, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        String slug = ascii.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (slug.length() > MAX_LENGTH) {
            slug = slug.substring(0, MAX_LENGTH).replaceAll("-+$", "");
        }
        return slug.isEmpty() ? fallback : slug;
    }

    /** The slug from the text, or the slug plus a short random ending when it is already taken. */
    public static String unique(String text, String fallback, Predicate<String> taken) {
        String base = slugify(text, fallback);
        String candidate = base;
        while (taken.test(candidate)) {
            candidate = base + "-" + randomEnding();
        }
        return candidate;
    }

    private static String randomEnding() {
        StringBuilder ending = new StringBuilder();
        for (int i = 0; i < 5; i++) {
            ending.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return ending.toString();
    }
}
