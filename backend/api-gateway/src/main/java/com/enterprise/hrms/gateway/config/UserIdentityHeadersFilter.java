package com.enterprise.hrms.gateway.config;

import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.stream.Collectors;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;

/**
 * Injects trusted identity headers ({@code X-User-Id}, {@code X-User-Email}, {@code X-User-Roles})
 * from the validated Keycloak JWT into downstream microservice requests.
 */
@Component
public class UserIdentityHeadersFilter implements GlobalFilter, Ordered {

    @Value("${hrms.iam-profile-url:}")
    private String profileUrl = "";
    private final WebClient iam = WebClient.create();

    private record Profile(String employeeId, String userId) {}

    private Mono<ServerWebExchange> linkEmployee(ServerWebExchange exchange) {
        var request = exchange.getRequest();
        var headers = request.getHeaders();
        String path = request.getURI().getPath();
        String roles = headers.getFirst("X-User-Roles");
        if (profileUrl.isBlank() || roles == null
                || !path.matches("/api/v1/(employees|time|payroll|offboarding)(/.*)?")) {
            return Mono.just(exchange);
        }
        if (!path.startsWith("/api/v1/payroll/form16/") && !path.endsWith("/fnf-decision")
                && !java.util.Arrays.asList(roles.split(",")).contains("ROLE_EMPLOYEE")) {
            return Mono.just(exchange);
        }
        return iam.get().uri(profileUrl).headers(out -> {
            for (String key : java.util.List.of("X-User-Id", "X-User-Email", "X-User-Roles")) {
                if (headers.getFirst(key) != null) out.set(key, headers.getFirst(key));
            }
        }).retrieve().bodyToMono(Profile.class).timeout(Duration.ofSeconds(4))
                .onErrorMap(error -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Employee directory unavailable", error))
                .filter(p -> StringUtils.hasText(p.employeeId()) && !p.employeeId().equals(p.userId()))
                .map(p -> exchange.mutate().request(request.mutate()
                        .header("X-User-Employee-Id", p.employeeId()).build()).build())
                .defaultIfEmpty(exchange);
    }

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE - 10;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
                .map(SecurityContext::getAuthentication)
                .filter(Authentication::isAuthenticated)
                .flatMap(auth -> linkEmployee(mutateExchange(exchange, auth)))
                .defaultIfEmpty(exchange)
                .flatMap(chain::filter);
    }

    private ServerWebExchange mutateExchange(ServerWebExchange exchange, Authentication auth) {
        ServerHttpRequest.Builder builder = exchange.getRequest().mutate()
                .headers(headers -> {
                    headers.remove("X-User-Employee-Id");
                    headers.remove("X-User-Id");
                    headers.remove("X-User-Email");
                    headers.remove("X-User-Roles");
                });

        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            Jwt jwt = jwtAuth.getToken();
            String userId = StringUtils.hasText(jwt.getClaimAsString("preferred_username"))
                    ? jwt.getClaimAsString("preferred_username")
                    : jwt.getSubject();
            String email = jwt.getClaimAsString("email");
            String roles = auth.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .collect(Collectors.joining(","));

            if (StringUtils.hasText(userId)) {
                builder.header("X-User-Id", userId);
            }
            if (StringUtils.hasText(email)) {
                builder.header("X-User-Email", email);
            }
            if (StringUtils.hasText(roles)) {
                builder.header("X-User-Roles", roles);
            }
        }

        return exchange.mutate().request(builder.build()).build();
    }
}
