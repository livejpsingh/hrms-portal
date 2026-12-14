package com.enterprise.hrms.gateway.config;

import org.junit.jupiter.api.Test;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

class UserIdentityHeadersFilterTest {

    private final UserIdentityHeadersFilter filter = new UserIdentityHeadersFilter();

    @Test
    void shouldRemoveClientIdentityHeadersForAuthenticatedNonJwtRequests() {
        var exchange = exchangeWithIdentityHeaders();
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(
                "employee", "credentials", List.of());

        ServerHttpRequest forwardedRequest = filterWithAuthentication(exchange, authentication);

        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Id")).isNull();
        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Email")).isNull();
        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Roles")).isNull();
        assertThat(filter.getOrder()).isEqualTo(org.springframework.core.Ordered.LOWEST_PRECEDENCE - 10);
    }

    @Test
    void shouldPopulateIdentityHeadersFromJwtClaimsAndAuthorities() {
        var exchange = exchangeWithIdentityHeaders();
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("subject-123")
                .claim("preferred_username", "employee-123")
                .claim("email", "employee@example.com")
                .build();
        Authentication authentication = new JwtAuthenticationToken(jwt, List.of(
                new SimpleGrantedAuthority("ROLE_EMPLOYEE"),
                new SimpleGrantedAuthority("ROLE_MANAGER")));

        ServerHttpRequest forwardedRequest = filterWithAuthentication(exchange, authentication);

        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Id")).isEqualTo("employee-123");
        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Employee-Id")).isNull();
        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Email")).isEqualTo("employee@example.com");
        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Roles"))
                .isEqualTo("ROLE_EMPLOYEE,ROLE_MANAGER");
    }

    @Test
    void shouldFallbackToJwtSubjectAndSkipBlankOptionalHeaders() {
        var exchange = exchangeWithIdentityHeaders();
        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("subject-456")
                .claim("preferred_username", " ")
                .claim("email", " ")
                .build();
        Authentication authentication = new JwtAuthenticationToken(jwt, List.of());

        ServerHttpRequest forwardedRequest = filterWithAuthentication(exchange, authentication);

        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Id")).isEqualTo("subject-456");
        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Email")).isNull();
        assertThat(forwardedRequest.getHeaders().getFirst("X-User-Roles")).isNull();
    }

    @Test
    void shouldForwardExchangeWhenNoAuthenticationContextExists() {
        var exchange = MockServerWebExchange.from(MockServerHttpRequest.get("/api/v1/health").build());
        AtomicReference<ServerWebExchange> forwardedExchange = new AtomicReference<>();

        filter.filter(exchange, nextExchange -> {
            forwardedExchange.set(nextExchange);
            return Mono.empty();
        }).block();

        assertThat(forwardedExchange.get()).isSameAs(exchange);
    }

    @Test
    void forwardsOnlyTheEmployeeLinkFromIam() throws Exception {
        var server = com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/me", request -> {
            byte[] body = """
                    {"employeeId":"EMP-9234","userId":"tester","roles":["ROLE_EMPLOYEE"]}
                    """.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            request.getResponseHeaders().set("Content-Type", "application/json");
            request.sendResponseHeaders(200, body.length);
            try (var out = request.getResponseBody()) { out.write(body); }
        });
        server.start();
        try {
            org.springframework.test.util.ReflectionTestUtils.setField(filter, "profileUrl",
                    "http://127.0.0.1:" + server.getAddress().getPort() + "/me");
            var jwt = Jwt.withTokenValue("token").header("alg", "none").subject("tester").build();
            var auth = new JwtAuthenticationToken(jwt, List.of(new SimpleGrantedAuthority("ROLE_EMPLOYEE")));
            var exchange = MockServerWebExchange.from(MockServerHttpRequest.get("/api/v1/time/timesheets")
                    .header("X-User-Employee-Id", "untrusted").build());
            assertThat(filterWithAuthentication(exchange, auth).getHeaders().getFirst("X-User-Employee-Id"))
                    .isEqualTo("EMP-9234");
        } finally {
            server.stop(0);
        }
    }

    private ServerHttpRequest filterWithAuthentication(
            ServerWebExchange exchange,
            Authentication authentication
    ) {
        AtomicReference<ServerHttpRequest> forwardedRequest = new AtomicReference<>();
        filter.filter(exchange, nextExchange -> {
            forwardedRequest.set(nextExchange.getRequest());
            return Mono.empty();
        })
                .contextWrite(ReactiveSecurityContextHolder.withAuthentication(authentication))
                .block();
        return forwardedRequest.get();
    }

    private static ServerWebExchange exchangeWithIdentityHeaders() {
        return MockServerWebExchange.from(MockServerHttpRequest.get("/api/v1/employee/me")
                .header("X-User-Employee-Id", "untrusted")
                .header("X-User-Id", "spoofed-user")
                .header("X-User-Email", "spoofed@example.com")
                .header("X-User-Roles", "ROLE_SUPER_ADMIN")
                .build());
    }
}
