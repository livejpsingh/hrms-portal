package com.enterprise.hrms.gateway.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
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
}
