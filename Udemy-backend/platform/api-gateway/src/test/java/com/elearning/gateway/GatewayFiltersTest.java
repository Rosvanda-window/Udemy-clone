package com.elearning.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class GatewayFiltersTest {

    @Test
    void rateLimitAnswers429AfterTheLimit() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(2);
        int[] statuses = new int[3];
        for (int i = 0; i < 3; i++) {
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request("/api/v1/catalog/courses"), response, new MockFilterChain());
            statuses[i] = response.getStatus();
            if (i == 2) {
                assertThat(response.getHeader("Retry-After")).isNotNull();
                assertThat(response.getContentAsString()).contains("RATE_LIMITED");
            }
        }
        assertThat(statuses).containsExactly(200, 200, 429);
    }

    @Test
    void rateLimitSkipsHealthChecks() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(1);
        for (int i = 0; i < 3; i++) {
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request("/actuator/health"), response, new MockFilterChain());
            assertThat(response.getStatus()).isEqualTo(200);
        }
    }

    @Test
    void requestIdIsCreatedAndPassedOn() throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();
        new RequestIdFilter().doFilter(request("/api/v1/cart"), response, chain);
        String id = response.getHeader("X-Request-Id");
        assertThat(id).isNotBlank();
        assertThat(((HttpServletRequest) chain.getRequest()).getHeader("X-Request-Id")).isEqualTo(id);
    }

    @Test
    void plainRequestIdFromCallerIsKeptAndOddOneIsReplaced() throws Exception {
        MockHttpServletRequest good = request("/api/v1/cart");
        good.addHeader("X-Request-Id", "abc-123");
        MockHttpServletResponse goodResponse = new MockHttpServletResponse();
        new RequestIdFilter().doFilter(good, goodResponse, new MockFilterChain());
        assertThat(goodResponse.getHeader("X-Request-Id")).isEqualTo("abc-123");

        MockHttpServletRequest bad = request("/api/v1/cart");
        bad.addHeader("X-Request-Id", "bad id\nwith newline");
        MockHttpServletResponse badResponse = new MockHttpServletResponse();
        new RequestIdFilter().doFilter(bad, badResponse, new MockFilterChain());
        assertThat(badResponse.getHeader("X-Request-Id")).doesNotContain("bad id");
    }

    private static MockHttpServletRequest request(String path) {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
        request.setRemoteAddr("10.0.0.1");
        return request;
    }
}
