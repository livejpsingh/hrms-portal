package com.enterprise.hrms.gateway.config;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.WebFilterChainProxy;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import org.springframework.web.server.WebHandler;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class SecurityConfigTest {

    @Test
    void shouldBuildSecurityChainCorsAndExtractKeycloakRoles() {
        SecurityConfig config = new SecurityConfig();
        SecurityConfig.CorsProperties corsProps = new SecurityConfig.CorsProperties();
        corsProps.setAllowedOrigins(List.of("http://localhost:4200"));
        assertThat(corsProps.getAllowedOrigins()).containsExactly("http://localhost:4200");

        CorsConfigurationSource corsSource = config.corsConfigurationSource(corsProps);
        CorsConfiguration cors = corsSource.getCorsConfiguration(
                MockServerWebExchange.from(MockServerHttpRequest.get("/api/v1/iam/me").build()));
        assertThat(cors).isNotNull();
        assertThat(cors.getAllowedOrigins()).containsExactly("http://localhost:4200");

        var ctx = new org.springframework.context.support.GenericApplicationContext();
        ctx.registerBean(org.springframework.security.oauth2.jwt.ReactiveJwtDecoder.class,
                () -> org.mockito.Mockito.mock(org.springframework.security.oauth2.jwt.ReactiveJwtDecoder.class));
        ctx.refresh();
        ServerHttpSecurity http = ServerHttpSecurity.http();
        ReflectionTestUtils.invokeMethod(http, "setApplicationContext", ctx);
        var filterChain = config.springSecurityFilterChain(http, corsSource);
        assertThat(filterChain).isNotNull();

        @SuppressWarnings("unchecked")
        var converter = (org.springframework.core.convert.converter.Converter<Jwt, Mono<org.springframework.security.authentication.AbstractAuthenticationToken>>)
                ReflectionTestUtils.invokeMethod(config, "keycloakJwtAuthenticationConverter");
        assertThat(converter).isNotNull();

        Jwt jwt = new Jwt(
                "token-value",
                Instant.now(),
                Instant.now().plusSeconds(300),
                Map.of("alg", "RS256"),
                Map.of(
                        "sub", "USR-1004",
                        "realm_access", Map.of("roles", List.of("ROLE_EMPLOYEE", "RISK_AUDITOR", " ")),
                        "resource_access", Map.of(
                                "hrms-angular-spa", Map.of("roles", List.of("HR_OPS")),
                                "other-entry", "ignored"
                        )
                )
        );

        var auth = converter.convert(jwt).block();
        assertThat(auth).isNotNull();
        assertThat(auth.getAuthorities())
                .extracting("authority")
                .contains("ROLE_EMPLOYEE", "ROLE_RISK_AUDITOR", "ROLE_HR_OPS");

        // Also test JWT without realm_access / resource_access and non-collection roles
        Jwt emptyJwt = new Jwt(
                "token-value",
                Instant.now(),
                Instant.now().plusSeconds(300),
                Map.of("alg", "RS256"),
                Map.of("sub", "USR-1005", "realm_access", Map.of("roles", "not-a-list"))
        );
        var emptyAuth = converter.convert(emptyJwt).block();
        assertThat(emptyAuth).isNotNull();
        assertThat(emptyAuth.getAuthorities())
                .extracting("authority")
                .noneMatch(a -> a.toString().startsWith("ROLE_"));
    }

    @Test
    void shouldEnforceRbacAcrossAdminEmployeeNotificationsAndPiiUnmask() {
        SecurityConfig config = new SecurityConfig();
        SecurityConfig.CorsProperties corsProps = new SecurityConfig.CorsProperties();
        CorsConfigurationSource corsSource = config.corsConfigurationSource(corsProps);

        var ctx = new org.springframework.context.support.GenericApplicationContext();
        ctx.registerBean(org.springframework.security.oauth2.jwt.ReactiveJwtDecoder.class,
                () -> org.mockito.Mockito.mock(org.springframework.security.oauth2.jwt.ReactiveJwtDecoder.class));
        ctx.refresh();

        ServerHttpSecurity http = ServerHttpSecurity.http();
        ReflectionTestUtils.invokeMethod(http, "setApplicationContext", ctx);
        SecurityWebFilterChain filterChain = config.springSecurityFilterChain(http, corsSource);
        WebFilterChainProxy securityFilter = new WebFilterChainProxy(filterChain);

        Authentication employee = new UsernamePasswordAuthenticationToken(
                "employee@hrms.local", "n/a", List.of(new SimpleGrantedAuthority("ROLE_EMPLOYEE")));
        Authentication superAdmin = new UsernamePasswordAuthenticationToken(
                "admin@hrms.local", "n/a", List.of(new SimpleGrantedAuthority("ROLE_SUPER_ADMIN")));
        Authentication hrHead = new UsernamePasswordAuthenticationToken(
                "hr.head@hrms.local", "n/a", List.of(new SimpleGrantedAuthority("ROLE_HR_HEAD")));
        Authentication finance = new UsernamePasswordAuthenticationToken(
                "finance@hrms.local", "n/a", List.of(new SimpleGrantedAuthority("ROLE_FINANCE")));

        // Employee is forbidden on admin cache, pii-unmask, audit, risk-audit, recruitment, and restricted notification dispatch
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/admin/cache/policies", employee))
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/employees/EMP-0001/pii-unmask", employee))
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/audit/logs", employee))
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/notifications/send", employee))
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/notifications/render-pdf", employee))
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/risk-audit/queue", employee))
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/recruitment/requisitions", employee))
                .isEqualTo(HttpStatus.FORBIDDEN);

        // Employee is authorized on notification read/mark-read/mark-all-read/read-all and offboarding
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/notifications", employee))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.PATCH, "/api/v1/notifications/notif-1/read", employee))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/notifications/mark-all-read", employee))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/notifications/read-all", employee))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/offboarding/cases", employee))
                .isEqualTo(HttpStatus.OK);

        // Authorized roles succeed on admin cache, pii-unmask, audit, risk-audit, recruitment, and notification send/render-pdf
        Authentication riskAuditor = new UsernamePasswordAuthenticationToken(
                "auditor@hrms.local", "n/a", List.of(new SimpleGrantedAuthority("ROLE_RISK_AUDITOR")));
        Authentication vpHead = new UsernamePasswordAuthenticationToken(
                "vp@hrms.local", "n/a", List.of(new SimpleGrantedAuthority("ROLE_VP_HEAD")));
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/admin/cache/policies", superAdmin))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/admin/cache/policies", hrHead))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/employees/EMP-0001/pii-unmask", hrHead))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/employees/EMP-0001/pii-unmask", riskAuditor))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/audit/logs", finance))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/risk-audit/queue", hrHead))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.GET, "/api/v1/recruitment/requisitions", vpHead))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/notifications/send", finance))
                .isEqualTo(HttpStatus.OK);
        assertThat(executeRequest(securityFilter, HttpMethod.POST, "/api/v1/notifications/render-pdf", riskAuditor))
                .isEqualTo(HttpStatus.OK);
    }

    @Test
    void shouldForbidEmployeeFromPrivilegedEmployeePayrollAndTimesheetEndpoints() {
        SecurityConfig config = new SecurityConfig();
        SecurityConfig.CorsProperties corsProps = new SecurityConfig.CorsProperties();
        CorsConfigurationSource corsSource = config.corsConfigurationSource(corsProps);

        var ctx = new org.springframework.context.support.GenericApplicationContext();
        ctx.registerBean(org.springframework.security.oauth2.jwt.ReactiveJwtDecoder.class,
                () -> org.mockito.Mockito.mock(org.springframework.security.oauth2.jwt.ReactiveJwtDecoder.class));
        ctx.refresh();

        ServerHttpSecurity http = ServerHttpSecurity.http();
        ReflectionTestUtils.invokeMethod(http, "setApplicationContext", ctx);
        SecurityWebFilterChain filterChain = config.springSecurityFilterChain(http, corsSource);
        WebFilterChainProxy securityFilter = new WebFilterChainProxy(filterChain);

        Authentication employee = new UsernamePasswordAuthenticationToken(
                "employee@hrms.local", "n/a", List.of(new SimpleGrantedAuthority("ROLE_EMPLOYEE")));

        WebHandler terminalHandler = ex -> {
            ex.getResponse().setStatusCode(HttpStatus.OK);
            return ex.getResponse().setComplete();
        };
        WebFilter authInjectionFilter = (ex, chain) -> chain.filter(ex)
                .contextWrite(ReactiveSecurityContextHolder.withAuthentication(employee));

        WebTestClient client = WebTestClient.bindToWebHandler(terminalHandler)
                .webFilter(authInjectionFilter, securityFilter)
                .build();

        client.post().uri("/api/v1/employees").exchange().expectStatus().isForbidden();
        client.post().uri("/api/v1/payroll/batches/run").exchange().expectStatus().isForbidden();
        client.get().uri("/api/v1/payroll/ecr/2026-11").exchange().expectStatus().isForbidden();
        client.post().uri("/api/v1/time/timesheets/TS-1/approve").exchange().expectStatus().isForbidden();

        // Confirm self-scoped read endpoints remain accessible to ROLE_EMPLOYEE
        client.get().uri("/api/v1/employees/EMP-3088").exchange().expectStatus().isOk();
    }

    private HttpStatus executeRequest(
            WebFilterChainProxy securityFilter,
            HttpMethod method,
            String path,
            Authentication authentication
    ) {
        MockServerHttpRequest request = MockServerHttpRequest.method(method, path).build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        WebHandler terminalHandler = ex -> {
            ex.getResponse().setStatusCode(HttpStatus.OK);
            return ex.getResponse().setComplete();
        };

        WebFilter authInjectionFilter = (ex, chain) -> chain.filter(ex)
                .contextWrite(ReactiveSecurityContextHolder.withAuthentication(authentication));

        WebFilterChain chain = ex -> securityFilter.filter(ex, terminalHandler::handle);
        authInjectionFilter.filter(exchange, chain).block();
        return HttpStatus.valueOf(exchange.getResponse().getStatusCode().value());
    }
}
