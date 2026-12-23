package com.mag.core.filter.impl;

import com.mag.core.config.RouteConfig;
import com.mag.core.filter.FilterChain;
import com.mag.core.filter.GatewayContext;
import com.mag.core.filter.GatewayFilter;
import com.mag.core.http.HeaderPolicy;
import com.mag.core.model.GatewayRequest;
import com.mag.core.model.GatewayResponse;
import com.mag.core.upstream.UpstreamClient;
import com.mag.core.upstream.UpstreamResponse;
import com.mag.core.upstream.CacheAwareUpstreamClient;

import java.time.Duration;
import java.util.Map;
import java.util.Objects;

/**
 * M-A: Proxy Pipeline
 *
 * SRP: forwards the request to the upstream via {@link UpstreamClient}
 * and writes the upstream's response back into the context.
 * This is always the last filter in the chain.
 *
 * The injected {@code UpstreamClient} is a decorator chain:
 *   CachingUpstreamClient → ResilientUpstreamClient → HTTP implementation
 * ForwardFilter is unaware of this chain (DIP / Proxy pattern); every client
 * implementation remains substitutable at this boundary (LSP).
 */
public class ForwardFilter implements GatewayFilter {

    public static final String CACHE_ATTEMPTED_ATTRIBUTE = ForwardFilter.class.getName() + ".cacheAttempted";
    public static final String CACHE_HIT_ATTRIBUTE = ForwardFilter.class.getName() + ".cacheHit";

    private final UpstreamClient upstreamClient;
    private final RouteConfig routeConfig;

    public ForwardFilter(UpstreamClient upstreamClient) {
        this(upstreamClient, null);
    }

    public ForwardFilter(UpstreamClient upstreamClient, RouteConfig routeConfig) {
        this.upstreamClient = Objects.requireNonNull(upstreamClient);
        this.routeConfig = routeConfig;
    }

    @Override
    public void doFilter(GatewayContext ctx, FilterChain chain) {
        String requestId = ctx.getAttribute(RequestIdFilter.HEADER_REQUEST_ID);
        GatewayRequest request = requestWithRequestId(ctx.getRequest(), requestId);
        UpstreamResponse upstreamResponse;
        if (routeConfig != null && upstreamClient instanceof CacheAwareUpstreamClient cacheAwareClient) {
            CacheAwareUpstreamClient.CacheExecution execution = cacheAwareClient.executeWithCacheStatus(
                    request,
                    routeConfig.isCacheEnabled(),
                    Duration.ofSeconds(routeConfig.getCacheTtlSeconds()));
            upstreamResponse = Objects.requireNonNull(execution.response(), "upstream response must not be null");
            ctx.setAttribute(CACHE_ATTEMPTED_ATTRIBUTE, execution.cacheAttempted());
            ctx.setAttribute(CACHE_HIT_ATTRIBUTE, execution.cacheHit());
        } else {
            upstreamResponse = Objects.requireNonNull(
                    upstreamClient.execute(request), "upstream response must not be null");
        }

        GatewayResponse.Builder response = GatewayResponse.builder()
                .statusCode(upstreamResponse.getStatusCode())
                .body(upstreamResponse.getBody());
        for (Map.Entry<String, String> header : upstreamResponse.getHeaders().entrySet()) {
            if (!HeaderPolicy.isHopByHop(header.getKey())
                    && !RequestIdFilter.HEADER_REQUEST_ID.equalsIgnoreCase(header.getKey())) {
                response.header(header.getKey(), header.getValue());
            }
        }
        if (requestId != null) {
            response.header(RequestIdFilter.HEADER_REQUEST_ID, requestId);
        }
        ctx.setResponse(response.build());
    }

    private GatewayRequest requestWithRequestId(GatewayRequest original, String requestId) {
        GatewayRequest.Builder request = GatewayRequest.builder()
                .method(original.getMethod())
                .path(original.getPath());
        for (Map.Entry<String, String> header : original.getHeaders().entrySet()) {
            if (!HeaderPolicy.isHopByHop(header.getKey())
                    && !RequestIdFilter.HEADER_REQUEST_ID.equalsIgnoreCase(header.getKey())) {
                request.header(header.getKey(), header.getValue());
            }
        }
        if (requestId != null) {
            request.header(RequestIdFilter.HEADER_REQUEST_ID, requestId);
        }
        original.getQueryParams().forEach(request::queryParam);
        return request.build();
    }
}
