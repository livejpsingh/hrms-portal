package com.enterprise.hrms.gateway.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverterAdapter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;
import reactor.core.publisher.Mono;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Reactive Spring Security configuration for Keycloak OAuth2/OIDC JWT validation,
 * RBAC enforcement, and CORS allowlist handling.
 */
@Configuration
@EnableWebFluxSecurity
@EnableConfigurationProperties(SecurityConfig.CorsProperties.class)
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain springSecurityFilterChain(
            ServerHttpSecurity http,
            CorsConfigurationSource corsConfigurationSource
    ) {
        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .authorizeExchange(exchanges -> exchanges
                        .pathMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .pathMatchers("/actuator/health", "/actuator/info").permitAll()
                        .pathMatchers(HttpMethod.GET, "/dapr/subscribe", "/dapr/config").permitAll()
                        // External BGV vendor webhooks are authenticated via HMAC-SHA256 downstream
                        .pathMatchers("/api/v1/bgv/webhooks/**").permitAll()
                        // RBAC rules aligned with SPEC.md Section 4.2 #2 & #3 and app.routes.ts
                        .pathMatchers("/api/v1/cache/**", "/api/v1/admin/cache/**").hasAnyRole("SUPER_ADMIN", "HR_HEAD")
                        .pathMatchers("/api/v1/audit/**").hasAnyRole("RISK_AUDITOR", "HR_HEAD", "VP_HEAD", "FINANCE", "SUPER_ADMIN")
                        .pathMatchers(HttpMethod.POST, "/api/v1/payroll/batches/run").hasAnyRole("PAYROLL_ADMIN", "FINANCE", "HR_HEAD", "SUPER_ADMIN")
                        .pathMatchers(HttpMethod.GET, "/api/v1/payroll/ecr/**").hasAnyRole("PAYROLL_ADMIN", "FINANCE", "HR_HEAD", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/payroll/**").hasAnyRole("PAYROLL_ADMIN", "FINANCE", "HR_HEAD", "VP_HEAD", "MANAGER", "EMPLOYEE", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/risk-audit/**", "/api/v1/risk/**").hasAnyRole("RISK_AUDITOR", "HR_RECRUITER", "HR_HEAD", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/recruitment/**").hasAnyRole("HR_RECRUITER", "HR_HEAD", "VP_HEAD", "RISK_AUDITOR", "MANAGER", "PRODUCT_MANAGER", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/onboarding/**", "/api/v1/documents/**").hasAnyRole("HR_OPS", "HR_RECRUITER", "HR_HEAD", "VP_HEAD", "EMPLOYEE", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/bgv/**").hasAnyRole("HR_RECRUITER", "RISK_AUDITOR", "HR_OPS", "HR_HEAD", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/iam/**").authenticated()
                        .pathMatchers(HttpMethod.POST, "/api/v1/time/timesheets/*/approve").hasAnyRole("MANAGER", "PRODUCT_MANAGER", "HR_OPS", "HR_HEAD", "VP_HEAD", "PAYROLL_ADMIN", "FINANCE", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/time/**").hasAnyRole("EMPLOYEE", "MANAGER", "PRODUCT_MANAGER", "HR_OPS", "HR_HEAD", "VP_HEAD", "PAYROLL_ADMIN", "FINANCE", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/offboarding/**").hasAnyRole("EMPLOYEE", "HR_OPS", "HR_HEAD", "FINANCE", "PAYROLL_ADMIN", "SUPER_ADMIN")
                        .pathMatchers(HttpMethod.POST, "/api/v1/employees").hasAnyRole("HR_OPS", "HR_HEAD", "SUPER_ADMIN")
                        .pathMatchers(HttpMethod.POST, "/api/v1/employees/*/pii-unmask").hasAnyRole("HR_OPS", "HR_HEAD", "RISK_AUDITOR", "FINANCE", "PAYROLL_ADMIN", "SUPER_ADMIN")
                        .pathMatchers(HttpMethod.GET, "/api/v1/notifications", "/api/v1/notifications/**").authenticated()
                        .pathMatchers(HttpMethod.PATCH, "/api/v1/notifications/*/read").authenticated()
                        .pathMatchers(HttpMethod.POST, "/api/v1/notifications/mark-all-read", "/api/v1/notifications/read-all").authenticated()
                        .pathMatchers(HttpMethod.POST, "/api/v1/notifications/send", "/api/v1/notifications/render-pdf").hasAnyRole("HR_OPS", "FINANCE", "PAYROLL_ADMIN", "RISK_AUDITOR", "HR_HEAD", "SUPER_ADMIN")
                        .pathMatchers("/api/v1/notifications/**").hasAnyRole("HR_OPS", "FINANCE", "PAYROLL_ADMIN", "RISK_AUDITOR", "HR_HEAD", "SUPER_ADMIN")
                        .anyExchange().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(keycloakJwtAuthenticationConverter()))
                )
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(CorsProperties corsProperties) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(corsProperties.getAllowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With", "X-Tenant-Id", "X-Idempotency-Key", "traceparent"));
        config.setExposedHeaders(List.of("X-Request-Id", "traceparent"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    private Converter<Jwt, Mono<AbstractAuthenticationToken>> keycloakJwtAuthenticationConverter() {
        JwtAuthenticationConverter delegate = new JwtAuthenticationConverter();
        delegate.setJwtGrantedAuthoritiesConverter(this::extractKeycloakAuthorities);
        return new ReactiveJwtAuthenticationConverterAdapter(delegate);
    }

    private Collection<GrantedAuthority> extractKeycloakAuthorities(Jwt jwt) {
        List<GrantedAuthority> authorities = new ArrayList<>();

        Object realmAccessObj = jwt.getClaim("realm_access");
        if (realmAccessObj instanceof Map<?, ?> realmAccess) {
            addRoles(realmAccess.get("roles"), authorities);
        }

        Object resourceAccessObj = jwt.getClaim("resource_access");
        if (resourceAccessObj instanceof Map<?, ?> resourceAccess) {
            for (Object clientEntry : resourceAccess.values()) {
                if (clientEntry instanceof Map<?, ?> clientMap) {
                    addRoles(clientMap.get("roles"), authorities);
                }
            }
        }

        return authorities;
    }

    private void addRoles(Object rolesObj, List<GrantedAuthority> authorities) {
        if (!(rolesObj instanceof Collection<?> roles)) {
            return;
        }
        for (Object roleObj : roles) {
            if (roleObj != null) {
                String role = Objects.toString(roleObj).trim();
                if (!role.isEmpty()) {
                    String normalized = role.startsWith("ROLE_") ? role : "ROLE_" + role;
                    authorities.add(new SimpleGrantedAuthority(normalized));
                }
            }
        }
    }

    @ConfigurationProperties(prefix = "hrms.gateway.cors")
    public static class CorsProperties {
        private List<String> allowedOrigins = List.of("http://localhost:4200");

        public List<String> getAllowedOrigins() {
            return allowedOrigins;
        }

        public void setAllowedOrigins(List<String> allowedOrigins) {
            this.allowedOrigins = allowedOrigins;
        }
    }
}
