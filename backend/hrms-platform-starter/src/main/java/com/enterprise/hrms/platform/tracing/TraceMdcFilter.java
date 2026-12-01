package com.enterprise.hrms.platform.tracing;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Servlet filter extracting W3C {@code traceparent} or generating a trace ID into SLF4J {@link MDC}
 * and echoing it via the {@code X-Trace-Id} response header (HRMS-105).
 */
public class TraceMdcFilter extends OncePerRequestFilter {

    public static final String TRACEPARENT_HEADER = "traceparent";
    public static final String RESPONSE_TRACE_HEADER = "X-Trace-Id";
    public static final String MDC_TRACE_ID_KEY = "traceId";

    private static final Pattern HEX_32_PATTERN = Pattern.compile("^[0-9a-fA-F]{32}$");
    private static final String ALL_ZERO_TRACE_ID = "00000000000000000000000000000000";

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String traceId = resolveTraceId(request.getHeader(TRACEPARENT_HEADER));
        MDC.put(MDC_TRACE_ID_KEY, traceId);
        response.setHeader(RESPONSE_TRACE_HEADER, traceId);
        try {
            filterChain.doFilter(request, response);
        } finally {
            MDC.remove(MDC_TRACE_ID_KEY);
        }
    }

    static String resolveTraceId(String traceparent) {
        if (traceparent != null && !traceparent.isBlank()) {
            String[] parts = traceparent.trim().split("-");
            if (parts.length == 4 && HEX_32_PATTERN.matcher(parts[1]).matches() && !ALL_ZERO_TRACE_ID.equals(parts[1])) {
                return parts[1].toLowerCase();
            }
        }
        return UUID.randomUUID().toString().replace("-", "");
    }
}
