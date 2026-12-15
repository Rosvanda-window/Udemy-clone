package com.elearning.common.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

class PageResponseTest {

    @Test
    void copiesPageMetadata() {
        PageImpl<String> page = new PageImpl<>(List.of("c", "d"), PageRequest.of(1, 2), 5);

        PageResponse<String> response = PageResponse.from(page);

        assertThat(response.items()).containsExactly("c", "d");
        assertThat(response.page()).isEqualTo(1);
        assertThat(response.size()).isEqualTo(2);
        assertThat(response.totalItems()).isEqualTo(5);
        assertThat(response.totalPages()).isEqualTo(3);
    }

    @Test
    void mapsItems() {
        PageImpl<Integer> page = new PageImpl<>(List.of(1, 2, 3), PageRequest.of(0, 10), 3);

        PageResponse<String> response = PageResponse.from(page, n -> "item-" + n);

        assertThat(response.items()).containsExactly("item-1", "item-2", "item-3");
        assertThat(response.page()).isZero();
        assertThat(response.totalPages()).isEqualTo(1);
    }

    @Test
    void emptyPage() {
        PageResponse<String> response = PageResponse.from(new PageImpl<String>(List.of(), PageRequest.of(0, 20), 0));

        assertThat(response.items()).isEmpty();
        assertThat(response.totalItems()).isZero();
        assertThat(response.totalPages()).isZero();
    }
}
