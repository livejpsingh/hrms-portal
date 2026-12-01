package com.enterprise.hrms.platform.tracing;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TraceMdcFilterTest {

    @Test
    void shouldExtractW3CTraceparentIntoMdcAndResponseHeader() throws ServletException, IOException {
        TraceMdcFilter filter = new TraceMdcFilter();
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader(TraceMdcFilter.TRACEPARENT_HEADER, "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01");
        MockHttpServletResponse response = new MockHttpServletResponse();

        AtomicReference<String> capturedMdc = new AtomicReference<>();
        FilterChain chain = (req, res) -> capturedMdc.set(MDC.get(TraceMdcFilter.MDC_TRACE_ID_KEY));

        filter.doFilter(request, response, chain);

        assertThat(capturedMdc.get()).isEqualTo("4bf92f3577b34da6a3ce929d0e0e4736");
        assertThat(response.getHeader(TraceMdcFilter.RESPONSE_TRACE_HEADER)).isEqualTo("4bf92f3577b34da6a3ce929d0e0e4736");
        assertThat(MDC.get(TraceMdcFilter.MDC_TRACE_ID_KEY)).isNull();
    }

    @Test
    void shouldGenerateTraceIdWhenTraceparentMissingOrInvalidAndCleanUpOnError() throws ServletException, IOException {
        TraceMdcFilter filter = new TraceMdcFilter();

        MockHttpServletRequest reqMissing = new MockHttpServletRequest();
        MockHttpServletResponse resMissing = new MockHttpServletResponse();
        filter.doFilter(reqMissing, resMissing, (req, res) -> {
        });
        assertThat(resMissing.getHeader(TraceMdcFilter.RESPONSE_TRACE_HEADER)).matches("^[0-9a-f]{32}$");

        assertThat(TraceMdcFilter.resolveTraceId("   ")).matches("^[0-9a-f]{32}$");
        assertThat(TraceMdcFilter.resolveTraceId("invalid-header")).matches("^[0-9a-f]{32}$");
        assertThat(TraceMdcFilter.resolveTraceId("00-00000000000000000000000000000000-00f067aa0ba902b7-01"))
                .matches("^[0-9a-f]{32}$")
                .isNotEqualTo("00000000000000000000000000000000");

        MockHttpServletRequest reqError = new MockHttpServletRequest();
        MockHttpServletResponse resError = new MockHttpServletResponse();
        assertThatThrownBy(() -> filter.doFilter(reqError, resError, (req, res) -> {
            throw new ServletException("boom");
        })).isInstanceOf(ServletException.class);
        assertThat(MDC.get(TraceMdcFilter.MDC_TRACE_ID_KEY)).isNull();
    }
}
