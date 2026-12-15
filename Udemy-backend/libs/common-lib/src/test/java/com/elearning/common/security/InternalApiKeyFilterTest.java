package com.elearning.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

class InternalApiKeyFilterTest {

    private final InternalApiKeyFilter filter = new InternalApiKeyFilter("secret-key");

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    /** The authentication that was visible while the request was inside the filter chain. */
    private Authentication run(String path, String keyHeader) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
        request.setRequestURI(path);
        if (keyHeader != null) {
            request.addHeader(InternalApiKeyFilter.HEADER, keyHeader);
        }
        Authentication[] seen = new Authentication[1];
        MockFilterChain chain = new MockFilterChain() {
            @Override
            public void doFilter(jakarta.servlet.ServletRequest req, jakarta.servlet.ServletResponse res) {
                seen[0] = SecurityContextHolder.getContext().getAuthentication();
            }
        };
        filter.doFilter(request, new MockHttpServletResponse(), chain);
        return seen[0];
    }

    @Test
    void rightKeyOnInternalPathBecomesInternalRole() throws Exception {
        Authentication auth = run("/internal/courses/1", "secret-key");

        assertThat(auth).isNotNull();
        assertThat(auth.getAuthorities()).extracting(Object::toString).containsExactly("ROLE_INTERNAL");
    }

    @Test
    void wrongKeyStaysAnonymous() throws Exception {
        assertThat(run("/internal/courses/1", "nope")).isNull();
    }

    @Test
    void missingKeyStaysAnonymous() throws Exception {
        assertThat(run("/internal/courses/1", null)).isNull();
    }

    @Test
    void otherPathsAreNotTouched() throws Exception {
        assertThat(run("/api/v1/courses", "secret-key")).isNull();
    }
}
