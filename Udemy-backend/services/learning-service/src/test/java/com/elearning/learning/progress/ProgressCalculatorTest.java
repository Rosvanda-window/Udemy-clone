package com.elearning.learning.progress;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;

class ProgressCalculatorTest {

    private final UUID a = UUID.randomUUID();
    private final UUID b = UUID.randomUUID();
    private final UUID c = UUID.randomUUID();

    @Test
    void percentIsRoundedDown() {
        assertThat(ProgressCalculator.calculate(Set.of(a, b, c), Set.of(a)).percent()).isEqualTo(33);
        assertThat(ProgressCalculator.calculate(Set.of(a, b, c), Set.of(a, b)).percent()).isEqualTo(66);
        assertThat(ProgressCalculator.calculate(Set.of(a, b, c), Set.of(a, b, c)).percent()).isEqualTo(100);
    }

    @Test
    void deletedLecturesAreIgnored() {
        UUID deleted = UUID.randomUUID();
        ProgressCalculator.Progress progress = ProgressCalculator.calculate(Set.of(a, b), Set.of(a, deleted));
        assertThat(progress.percent()).isEqualTo(50);
        assertThat(progress.completed()).containsExactly(a);
    }

    @Test
    void courseWithoutLecturesIsZero() {
        assertThat(ProgressCalculator.calculate(Set.of(), Set.of(a)).percent()).isZero();
    }

    @Test
    void newLectureLowersPercent() {
        assertThat(ProgressCalculator.calculate(Set.of(a, b), Set.of(a, b)).percent()).isEqualTo(100);
        assertThat(ProgressCalculator.calculate(Set.of(a, b, c), Set.of(a, b)).percent()).isEqualTo(66);
    }
}
