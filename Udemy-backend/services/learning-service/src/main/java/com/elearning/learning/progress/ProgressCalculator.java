package com.elearning.learning.progress;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/** Progress is measured against the lectures that exist and are READY now, so deleted lectures never count. */
public final class ProgressCalculator {

    public record Progress(Set<UUID> completed, int percent) {
    }

    private ProgressCalculator() {
    }

    public static Progress calculate(Set<UUID> readyLectures, Set<UUID> doneLectures) {
        Set<UUID> counted = new HashSet<>(doneLectures);
        counted.retainAll(readyLectures);
        int percent = readyLectures.isEmpty() ? 0 : (int) (counted.size() * 100L / readyLectures.size());
        return new Progress(counted, percent);
    }
}
