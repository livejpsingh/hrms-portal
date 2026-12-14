package com.enterprise.hrms.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.context.annotation.Bean;
import reactor.core.publisher.Mono;

import java.net.InetSocketAddress;
import java.security.Principal;
import java.util.Optional;

/**
 * Entry point for the HRMS Spring Cloud API Gateway.
 */
@SpringBootApplication
public class ApiGatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }

    /**
     * Resolves rate-limit keys using the authenticated JWT subject when present,
     * falling back to the client IP address for unauthenticated endpoints.
     */
    @Bean
    public KeyResolver userOrIpKeyResolver() {
        return exchange -> exchange.getPrincipal()
                .flatMap(principal -> Mono.justOrEmpty(principal.getName()))
                .switchIfEmpty(Mono.fromSupplier(() ->
                        Optional.ofNullable(exchange.getRequest().getRemoteAddress())
                                .map(InetSocketAddress::getHostString)
                                .orElse("unknown")
                ));
    }
}
